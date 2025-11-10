# Restaurant Billing System

A pure frontend restaurant billing system built with HTML, CSS, and JavaScript. All data is stored in browser localStorage - no backend server required!

## Features

✅ **Menu Management (CRUD)**
- Add, edit, delete menu items
- Support for images (URL or local paths)
- Pre-populated with 7 default items: Idli, Puttu, Poori, Coffee, Dosa, Vada, Palam Puri

✅ **Billing System**
- Click menu items to add to cart
- Adjust quantities
- Real-time total calculation
- Customer name input (optional)

✅ **Payment Features**
- **Payment Button**: Generate invoice and save to localStorage
- **QR Code**: Generate QR code for payment using QRCode.js
- **Print Bill**: Generate and download PDF bill using jsPDF
- **Clear Cart**: Reset cart to empty

✅ **Sales Reports**
- **Daily Sales Report**: Filter by date, shows total sales, transactions, and item-wise breakdown
- **Monthly Sales Report**: Filter by month, shows totals, averages, and item summary

✅ **Dashboard**
- Today's sales summary
- Monthly sales overview
- Total menu items count
- Transaction statistics

✅ **Mobile Responsive**
- Fully responsive design
- Mobile-friendly interface
- Touch-optimized controls

## How to Use

1. **Open the Application**
   - Simply open `index.html` in your web browser
   - No server setup required!

2. **Menu Management**
   - Go to "Menu Management" section
   - Click "Add Menu Item" to add new items
   - Edit or delete existing items
   - Add image URLs or use local image paths

3. **Billing**
   - Go to "Billing" section
   - Click on menu items to add them to cart
   - Adjust quantities using +/- buttons
   - Use Payment button to generate invoice
   - Use QR Code button to generate payment QR code
   - Use Print Bill button to download PDF bill
   - Use Clear Cart button to empty the cart

4. **View Invoices**
   - Go to "Invoices" section
   - View all generated invoices
   - Click "View" to see invoice details

5. **Generate Reports**
   - Go to "Reports" section
   - Select date for daily report
   - Select month for monthly report
   - Click "Generate" to view reports

## Default Menu Items

The system comes pre-populated with these items:
- **Idli** - ₹30
- **Puttu** - ₹40
- **Poori** - ₹35
- **Coffee** - ₹20
- **Dosa** - ₹50
- **Vada** - ₹25
- **Palam Puri** - ₹45

## Images

Place menu item images in the `images/` folder:
- `idli.jpg`
- `puttu.jpg`
- `poori.jpg`
- `coffee.jpg`
- `dosa.jpg`
- `vada.jpg`
- `palam-puri.jpg`
- `default.jpg` (fallback image)

Or use image URLs in the menu item form.

## Data Storage

All data is stored in browser localStorage:
- Menu items: `restaurantMenuItems`
- Invoices: `restaurantInvoices`

Data persists across browser sessions but is specific to each browser/device.

## Technologies Used

- **HTML5** - Structure
- **CSS3** - Styling with modern design
- **JavaScript (ES6+)** - Functionality
- **QRCode.js** - QR code generation (CDN)
- **jsPDF** - PDF bill generation (CDN)
- **Font Awesome** - Icons (CDN)
- **Google Fonts (Poppins)** - Typography (CDN)

## Browser Compatibility

Works on all modern browsers:
- Chrome
- Firefox
- Safari
- Edge
- Mobile browsers

## Notes

- Data is stored locally in your browser
- Clearing browser data will delete all stored information
- Each browser/device has its own separate data
- No internet connection required after initial load (except for CDN resources)

## License

Free to use for personal and commercial purposes.
