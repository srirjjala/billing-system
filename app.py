from flask import Flask, render_template, request, jsonify, send_file
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, date, timedelta
from werkzeug.utils import secure_filename
import qrcode
import io
import base64
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
import os

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///vegetable_billing.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# Database Models
class Vegetable(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    price_per_kg = db.Column(db.Float, nullable=False)
    stock_quantity = db.Column(db.Float, default=0.0)
    unit = db.Column(db.String(20), default='kg')
    category = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'price_per_kg': self.price_per_kg,
            'stock_quantity': self.stock_quantity,
            'unit': self.unit,
            'category': self.category
        }

class Invoice(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    invoice_number = db.Column(db.String(50), unique=True, nullable=False)
    customer_name = db.Column(db.String(100))
    date = db.Column(db.Date, default=date.today)
    total_amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(50))
    payment_status = db.Column(db.String(20), default='pending')
    qr_code_data = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    items = db.relationship('InvoiceItem', backref='invoice', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'invoice_number': self.invoice_number,
            'customer_name': self.customer_name,
            'date': self.date.isoformat() if self.date else None,
            'total_amount': self.total_amount,
            'payment_method': self.payment_method,
            'payment_status': self.payment_status,
            'items': [item.to_dict() for item in self.items]
        }

class InvoiceItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    invoice_id = db.Column(db.Integer, db.ForeignKey('invoice.id'), nullable=False)
    vegetable_id = db.Column(db.Integer, db.ForeignKey('vegetable.id'), nullable=False)
    vegetable_name = db.Column(db.String(100))
    quantity = db.Column(db.Float, nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    total_price = db.Column(db.Float, nullable=False)
    
    vegetable = db.relationship('Vegetable', backref='invoice_items')
    
    def to_dict(self):
        return {
            'id': self.id,
            'vegetable_id': self.vegetable_id,
            'vegetable_name': self.vegetable_name,
            'quantity': self.quantity,
            'unit_price': self.unit_price,
            'total_price': self.total_price
        }

# Initialize database
with app.app_context():
    db.create_all()

# Routes
@app.route('/')
def index():
    return render_template('index.html')

# Vegetable CRUD Operations
@app.route('/api/vegetables', methods=['GET'])
def get_vegetables():
    vegetables = Vegetable.query.all()
    return jsonify([v.to_dict() for v in vegetables])

@app.route('/api/vegetables', methods=['POST'])
def create_vegetable():
    data = request.json
    try:
        vegetable = Vegetable(
            name=data['name'],
            price_per_kg=float(data['price_per_kg']),
            stock_quantity=float(data.get('stock_quantity', 0)),
            unit=data.get('unit', 'kg'),
            category=data.get('category', '')
        )
        db.session.add(vegetable)
        db.session.commit()
        return jsonify(vegetable.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/api/vegetables/<int:id>', methods=['PUT'])
def update_vegetable(id):
    vegetable = Vegetable.query.get_or_404(id)
    data = request.json
    try:
        vegetable.name = data.get('name', vegetable.name)
        vegetable.price_per_kg = float(data.get('price_per_kg', vegetable.price_per_kg))
        vegetable.stock_quantity = float(data.get('stock_quantity', vegetable.stock_quantity))
        vegetable.unit = data.get('unit', vegetable.unit)
        vegetable.category = data.get('category', vegetable.category)
        db.session.commit()
        return jsonify(vegetable.to_dict())
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@app.route('/api/vegetables/<int:id>', methods=['DELETE'])
def delete_vegetable(id):
    vegetable = Vegetable.query.get_or_404(id)
    db.session.delete(vegetable)
    db.session.commit()
    return jsonify({'message': 'Vegetable deleted successfully'})

# Invoice Operations
@app.route('/api/invoices', methods=['GET'])
def get_invoices():
    invoices = Invoice.query.order_by(Invoice.date.desc()).all()
    return jsonify([inv.to_dict() for inv in invoices])

@app.route('/api/invoices', methods=['POST'])
def create_invoice():
    data = request.json
    try:
        # Generate invoice number
        today = date.today()
        count = Invoice.query.filter(Invoice.date == today).count()
        invoice_number = f"INV-{today.strftime('%Y%m%d')}-{count + 1:04d}"
        
        # Create invoice
        invoice = Invoice(
            invoice_number=invoice_number,
            customer_name=data.get('customer_name', 'Walk-in Customer'),
            date=today,
            total_amount=float(data['total_amount']),
            payment_method=data.get('payment_method', 'cash'),
            payment_status=data.get('payment_status', 'completed')
        )
        
        # Create QR code for payment
        qr_data = f"Amount: ₹{invoice.total_amount}\nInvoice: {invoice_number}\nDate: {today}"
        invoice.qr_code_data = qr_data
        
        db.session.add(invoice)
        db.session.flush()
        
        # Add invoice items and update stock
        for item_data in data['items']:
            vegetable = Vegetable.query.get(item_data['vegetable_id'])
            if vegetable:
                invoice_item = InvoiceItem(
                    invoice_id=invoice.id,
                    vegetable_id=vegetable.id,
                    vegetable_name=vegetable.name,
                    quantity=float(item_data['quantity']),
                    unit_price=float(item_data['unit_price']),
                    total_price=float(item_data['total_price'])
                )
                db.session.add(invoice_item)
                
                # Update stock
                vegetable.stock_quantity -= float(item_data['quantity'])
        
        db.session.commit()
        return jsonify(invoice.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@app.route('/api/invoices/<int:id>', methods=['GET'])
def get_invoice(id):
    invoice = Invoice.query.get_or_404(id)
    return jsonify(invoice.to_dict())

@app.route('/api/invoices/<int:id>/pdf', methods=['GET'])
def generate_invoice_pdf(id):
    invoice = Invoice.query.get_or_404(id)
    
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    # Colors
    header_color = (0.4, 0.5, 0.9)  # Purple
    accent_color = (0.3, 0.7, 0.3)  # Green
    
    # Header Section
    p.setFillColorRGB(*header_color)
    p.rect(0, height - 100, width, 100, fill=1, stroke=0)
    
    p.setFillColorRGB(1, 1, 1)  # White text
    p.setFont("Helvetica-Bold", 24)
    p.drawString(50, height - 50, "VEGETABLE BILLING INVOICE")
    
    # Invoice details box
    p.setFillColorRGB(0.95, 0.95, 0.95)
    p.rect(50, height - 200, width - 100, 80, fill=1, stroke=0)
    
    p.setFillColorRGB(0, 0, 0)  # Black text
    p.setFont("Helvetica", 11)
    y = height - 150
    
    # Invoice details
    p.setFont("Helvetica-Bold", 12)
    p.drawString(60, y, "Invoice Number:")
    p.setFont("Helvetica", 11)
    p.drawString(180, y, invoice.invoice_number)
    
    y -= 20
    p.setFont("Helvetica-Bold", 12)
    p.drawString(60, y, "Date:")
    p.setFont("Helvetica", 11)
    p.drawString(180, y, invoice.date.strftime('%B %d, %Y'))
    
    y -= 20
    p.setFont("Helvetica-Bold", 12)
    p.drawString(60, y, "Customer:")
    p.setFont("Helvetica", 11)
    p.drawString(180, y, invoice.customer_name)
    
    y -= 40
    
    # Items table header
    p.setFillColorRGB(*header_color)
    p.rect(50, y - 25, width - 100, 25, fill=1, stroke=0)
    
    p.setFillColorRGB(1, 1, 1)
    p.setFont("Helvetica-Bold", 12)
    p.drawString(60, y - 15, "Item")
    p.drawString(250, y - 15, "Quantity")
    p.drawString(350, y - 15, "Unit Price")
    p.drawString(450, y - 15, "Total")
    
    y -= 35
    
    # Items
    p.setFillColorRGB(0, 0, 0)
    p.setFont("Helvetica", 10)
    row_height = 25
    item_count = 0
    
    for item in invoice.items:
        if y < 100:  # New page if needed
            p.showPage()
            y = height - 50
            p.setFont("Helvetica", 10)
        
        # Alternate row colors
        if item_count % 2 == 0:
            p.setFillColorRGB(0.98, 0.98, 0.98)
            p.rect(50, y - 20, width - 100, row_height, fill=1, stroke=0)
        
        p.setFillColorRGB(0, 0, 0)
        p.drawString(60, y - 10, item.vegetable_name[:30])  # Truncate long names
        
        # Get unit from vegetable or default
        unit = 'kg'
        if invoice.items:
            veg = Vegetable.query.get(item.vegetable_id)
            if veg:
                unit = veg.unit
        
        p.drawString(250, y - 10, f"{item.quantity:.2f} {unit}")
        p.drawString(350, y - 10, f"₹{item.unit_price:.2f}")
        p.drawString(450, y - 10, f"₹{item.total_price:.2f}")
        
        y -= row_height
        item_count += 1
    
    # Total section
    y -= 20
    p.setFillColorRGB(0.9, 0.9, 0.9)
    p.rect(350, y - 30, width - 400, 30, fill=1, stroke=0)
    
    p.setFillColorRGB(0, 0, 0)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(360, y - 15, "Total Amount:")
    p.setFillColorRGB(*accent_color)
    p.drawString(480, y - 15, f"₹{invoice.total_amount:.2f}")
    
    # Footer
    y = 50
    p.setFillColorRGB(0.7, 0.7, 0.7)
    p.setFont("Helvetica", 9)
    p.drawString(50, y, "Thank you for your business!")
    p.drawString(50, y - 15, "Generated by Vegetable Billing Software")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return send_file(
        buffer, 
        mimetype='application/pdf', 
        as_attachment=True, 
        download_name=f'invoice_{invoice.invoice_number}.pdf'
    )

@app.route('/api/qrcode', methods=['POST'])
def generate_qr_code():
    data = request.json
    qr_data = data.get('data', '')
    
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(qr_data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    
    img_base64 = base64.b64encode(buffer.getvalue()).decode()
    return jsonify({'qr_code': f'data:image/png;base64,{img_base64}'})

# Sales Reports
@app.route('/api/reports/daily', methods=['GET'])
def daily_sales_report():
    report_date = request.args.get('date', date.today().isoformat())
    try:
        report_date = datetime.strptime(report_date, '%Y-%m-%d').date()
    except:
        report_date = date.today()
    
    invoices = Invoice.query.filter(Invoice.date == report_date).all()
    
    total_sales = sum(inv.total_amount for inv in invoices)
    total_transactions = len(invoices)
    items_sold = {}
    
    for invoice in invoices:
        for item in invoice.items:
            if item.vegetable_name not in items_sold:
                items_sold[item.vegetable_name] = {'quantity': 0, 'revenue': 0}
            items_sold[item.vegetable_name]['quantity'] += item.quantity
            items_sold[item.vegetable_name]['revenue'] += item.total_price
    
    return jsonify({
        'date': report_date.isoformat(),
        'total_sales': total_sales,
        'total_transactions': total_transactions,
        'items_sold': items_sold,
        'invoices': [inv.to_dict() for inv in invoices]
    })

@app.route('/api/reports/monthly', methods=['GET'])
def monthly_sales_report():
    year = int(request.args.get('year', date.today().year))
    month = int(request.args.get('month', date.today().month))
    
    start_date = date(year, month, 1)
    if month == 12:
        end_date = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        end_date = date(year, month + 1, 1) - timedelta(days=1)
    
    invoices = Invoice.query.filter(
        Invoice.date >= start_date,
        Invoice.date <= end_date
    ).all()
    
    total_sales = sum(inv.total_amount for inv in invoices)
    total_transactions = len(invoices)
    daily_sales = {}
    items_sold = {}
    
    for invoice in invoices:
        day = invoice.date.day
        if day not in daily_sales:
            daily_sales[day] = 0
        daily_sales[day] += invoice.total_amount
        
        for item in invoice.items:
            if item.vegetable_name not in items_sold:
                items_sold[item.vegetable_name] = {'quantity': 0, 'revenue': 0}
            items_sold[item.vegetable_name]['quantity'] += item.quantity
            items_sold[item.vegetable_name]['revenue'] += item.total_price
    
    return jsonify({
        'year': year,
        'month': month,
        'start_date': start_date.isoformat(),
        'end_date': end_date.isoformat(),
        'total_sales': total_sales,
        'total_transactions': total_transactions,
        'daily_sales': daily_sales,
        'items_sold': items_sold,
        'invoices': [inv.to_dict() for inv in invoices]
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)

