// "What's new" notes for the POS (components/UpdateNotice.tsx).
// WHEN YOU DEPLOY A CHANGE that staff should know about, add a new entry at the TOP of RELEASES with a new, unique
// id and the next version number, and put the same number in package.json. Every user is then shown it once, after
// signing in, and must accept it before using the system. Write it for shop staff: short, plain sentences about what is
// different at the till and in the office.
//
// Versions follow semantic versioning, MAJOR.MINOR.PATCH:
//   MAJOR  a change that breaks how things were done before (e.g. old data or an old way of working no longer works);
//   MINOR  new features, or screens changed in a way staff need to know;
//   PATCH  fixes and cosmetic touches only.
// Raising MAJOR or MINOR sets the numbers to its right back to 0.

export type Release = {
  /** Unique and never reused, e.g. "2026-11-27a". A new id is what makes the pop-up show again. */
  id: string;
  /** Semantic version, "MAJOR.MINOR.PATCH" (see the top of this file). */
  version: string;
  /** Shown under the heading. */
  date: string;
  title: string;
  /** One change per line: a short name and what it means for the user. */
  changes: [string, string][];
};

export const RELEASES: Release[] = [
  {
    id: '2026-12-05b',
    version: '1.5.0',
    date: '5 December 2026',
    title: 'A clearer New Product/Goods screen and a loading screen',
    changes: [
      ['Support access button', 'For the Admin: the black Support panel is gone from Users & permissions. “Pause support access” or “Allow support access” is now a button beside “+ Create account”.'],
      ['See your password', 'On the sign-in page, tap the eye at the end of the password box to show what you typed, and tap it again to hide it. Check nobody is looking.'],
      ['Loading screen', 'When you open the system, the MNEST logo fills with colour while it loads, then the sign-in page appears.'],
      ['Three simple steps', 'The screen is now in three steps: delivery details, add what arrived, then check and receive. Tap a step at the top to jump to it. A bar at the bottom shows what is on the delivery, where it is going and “Receive into stock”. Use − and + to change how many arrived.'],
      ['Add items by scan or search', 'The long list of a supplier’s products and the “Anything else in the catalogue” box are gone from New Product/Goods. To add an item, scan it or type its name under “Scan what arrived”. The separate product name box under “New product” is gone too: type a new product’s name in the same box.'],
      ['Scan messages stay on screen', 'After a scan on New Product/Goods, the message saying what was scanned, or that a barcode is new, now stays where you can read it.'],
      ['Received into stands out', 'Where the goods go is now a highlighted panel with a large button for the warehouse and each branch. Check it before you receive.'],
    ],
  },
  {
    id: '2026-12-05a',
    version: '1.4.0',
    date: '5 December 2026',
    title: 'Accept updates, new top bars and New Product/Goods',
    changes: [
      ['Accept each update', 'After an update you must read what changed, tick that you accept it and tap “Accept” before you can use the system. If an update arrives while you are selling or the till is locked, it waits until the sale is finished and the till is unlocked.'],
      ['Version numbers', 'Updates are now numbered like 1.4.0: the first number is for big changes, the second for new features and the third for small fixes.'],
      ['Menu on phones and tablets', 'The MNEST logo is in the middle of the black bar at the top. The three-line menu button is now at the right end of the teal bar, beside your profile. Tablets held upright use this layout too.'],
      ['Side menu logo', 'The side menu shows the MNEST logo, a green line and “UnifiedPOS” side by side.'],
      ['New Product/Goods', 'In Suppliers, “Goods in” and “New product” are now one screen called “New Product/Goods”. Scan an item or carton, or type its name to find it. A product that is not in the system yet can be added to the same delivery.'],
      ['Prices on a delivery', 'Each item shows its shelf price and how many arrived; the Admin also sees the cost and can change the shelf price there. Amounts with pesewas, such as 12.50, can now be typed.'],
    ],
  },
  {
    id: '2026-12-04b',
    version: '1.3.1',
    date: '4 December 2026',
    title: 'New Adinkra background',
    changes: [
      ['Fresh symbols behind your screens', 'The POS background now shows Gye Nyame, Sankofa, Dwennimmen, Bese Saka, Nyame Dua and Duafe. It covers the back office, the till and the rider screens. Nothing about how you work has changed.'],
    ],
  },
  {
    id: '2026-12-04a',
    version: '1.3.0',
    date: '4 December 2026',
    title: 'Demo accounts for training',
    changes: [
      ['Practise on a demo account', 'There is now a demo account for each level: Admin, Manager, Supervisor, Sales staff, Rider and Support. Each can do everything that level can do. Your own account has not changed. Ask your Admin for the demo sign-in details.'],
      ['Practice mode', 'A demo account works on its own sample records, shown by a yellow Practice mode tag. Nothing you do there changes real sales, stock or accounts. Never use a demo account to serve a real customer: the sale is not recorded. Press Reset on the tag to start the practice records afresh.'],
    ],
  },
  {
    id: '2026-11-28b',
    version: '1.2.0',
    date: '28 November 2026',
    title: 'Supplier claims, reports, stock sheets and a fresh look',
    changes: [
      ['Add a supplier', 'In Damages & suppliers → Suppliers, tap “+ Add supplier”. Add their email and WhatsApp number so claims can be sent to them. The supplier also appears in Suppliers.'],
      ['Supplier claim report', 'Every supplier claim now has a full report: the items, where and how they were damaged, the value and what you are asking for. Use View claim report, Print claim or Download claim (PDF).'],
      ['Send claims by email or WhatsApp', '“Send claim to supplier” lets you send the report to the supplier’s email or WhatsApp. Your email app or WhatsApp opens with the report written in. To add the PDF, download it and attach it, or on a phone use Share PDF.'],
      ['Page numbers on stock sheets', 'The Stock count sheet, Stock list and Reorder list now print with “Page 1 of 5” at the bottom of each page, and the headings repeat on every page.'],
      ['Adjust stock', 'Tapping Adjust in Inventory now opens a window straight away. Choose the reason and branch, type the quantity or use − and +, then Save adjustment.'],
      ['Teal top bar', 'Back, search, branch, notifications and your profile now sit on a teal bar at the top of every page. Search is now the white magnifying-glass icon: tap it and the search box opens. Press Esc or × to close it.'],
      ['Warehouse & transfers report', 'A new report lists every supplier delivery and transfer with its status, units, damage on arrival and the warehouse stock. Find it in Reports → Warehouse & transfers, or in Warehouse & transfers → Report. Print it, save it as a PDF, export it or send it.'],
      ['Damages & supplier claims report', 'A new report shows every damage record by cause, branch and supplier, and what was claimed, recovered or written off. Find it in Reports → Damages & suppliers, or in Damages & suppliers → Report.'],
      ['Track claims', 'Damages & suppliers → Track claims: search any claim by its number or the supplier’s reference. Each claim shows 7 steps: prepared, sent, items handed over (collected by the supplier or delivered by us), supplier received, supplier decision, received back (replacement into stock, or credit note) and closed. The Activity list shows what the company and the supplier did, and when.'],
      ['Inventory and Products reports', 'Inventory now has an “Inventory report” tab next to Stock take, and Products has a “Products report” button next to Import CSV. Both are also in Reports. Reports now print with page numbers (“Page 1 of 4”) and the column headings repeat on every page.'],
      ['Red close buttons', 'The × that closes windows, messages and panels is now red everywhere, so it is easy to find.'],
      ['Version number', 'This window now shows the system version beside “What’s new”.'],
      ['Fuller claim letter', 'The supplier claim report now has a full letter: “Dear …” on its own line, what happened, what we ask the supplier to do (numbered) and who to contact.'],
      ['Scan to pick the product', 'The scan box has a scan icon and the Camera / Barcode scanner switch. Camera asks to use the tablet camera and opens it. A USB or Bluetooth barcode scanner works straight away, without clicking in the box first.'],
      ['New category while adding a product', 'In Add product, “+ Add a new category” sits beside Category. Type the name, tap Add, and it is selected without leaving the form.'],
      ['Shop barcode button', '“No barcode on the pack? Create a shop barcode” is now a clear button under the barcode box.'],
      ['Adinkra background', 'Every page of the POS now has a light pattern of Ghanaian Adinkra symbols in the background.'],
    ],
  },
  {
    id: '2026-11-28a',
    version: '1.1.0',
    date: '28 November 2026',
    title: 'Easier to read and tidier on phones',
    changes: [
      ['Text follows your device', 'Text across the POS and the shop now grows or shrinks with the text size set on your phone, tablet or browser. Receipts and printed documents print at the same size as before.'],
      ['Till on phones', 'On a phone, Log out and “Work offline” are now in the More menu. The small dot on your picture shows the connection: green is online, red is offline. When the till is offline, an Offline button also shows in the top bar.'],
      ['Home figures', 'Sales today, Profit and Orders today now sit in larger cards at the top of Home. The other figures follow below, and you can still rearrange them.'],
      ['Tax wording at the till', 'For a sale to an individual, the sale card now says “VAT, NHIL and GETFund · inclusive”, the same as the receipt.'],
      ['Side menu', 'The top of the side menu now shows the MNEST Systems logo with “UnifiedPOS” under it, the same as the sign-in page. Home also has a light Adinkra symbol pattern in the background.'],
    ],
  },
  {
    id: '2026-11-27a',
    version: '1.0.0',
    date: '27 November 2026',
    title: 'Payments, receipts and update notices',
    changes: [
      ['Choose the payment method', 'No method is selected for you on “Take payment”. Choose how the customer is paying. The receipt and invoice appear only after the payment is made. (The Credit sale screen still starts on Credit sale.)'],
      ['Confirm money you have received', 'For every payment, tick that you have received the money: the cash in your hand, the Mobile Money or GhPay confirmation, or both parts of a split payment. Only then can you complete the sale. The system then processes the payment (a spinning circle) and shows “Payment successful” before the receipt.'],
      ['Receipt QR code', 'The customer can scan the QR code on their receipt with a phone camera to see the items they bought and the totals. At Return / exchange, scanning it still finds the sale.'],
      ['Credit sale deposits', 'If the customer pays something now, choose Cash, Mobile Money or GhPay and tick that you received it. Only cash deposits count in your cash drawer.'],
      ['Put on account', 'You are now asked to confirm before a sale is put on a customer’s account.'],
      ['Receipts', 'A dashed line now separates the items from the Subtotal on sales and credit sales receipts. The receipt thanks the customer by name, and the GRA E-VAT code is gone: the large QR code at the bottom is the one to scan at Return / exchange to find the sale.'],
      ['Messages to particular people', 'The Admin can now send a message to particular employees by name, as well as to whole groups.'],
      ['Camera or barcode scanner', 'Under “Scanning with”, tap Camera to scan with the device camera: your browser asks to allow the camera, then the scanner opens. Tap Barcode scanner to use a USB or Bluetooth scanner instead: the camera turns off and the search box is ready. You can switch at any time.'],
      ['Signing in and out by QR', 'To scan the gate QR code, open your profile at the top right of the home screen and choose “My sign-in, ID card, payslips & leave”.'],
      ['Your photo', 'Add your picture from your profile at the top right (tap the picture in the menu) or from your profile at the bottom of the side menu. It saves as soon as you choose it.'],
      ['Install the app', 'The sign-in page now shows “Install MNest UnifiedPOS” until you close it. Installing asks for your username and 6-digit passcode.'],
      ['Update notices', 'When the system is updated, you will see this window. Read the changes, then close it. If an update arrives while you are working, finish your sale and tap “Update now”. Each update is shown to you only once.'],
    ],
  },
];

/**
 * versionOf: the version shown to staff for a release, e.g. "v1.4.0". Input: the release.
 * Shown in the "What's new" window (components/UpdateNotice.tsx).
 */
export const versionOf = (r: Release) => 'v' + r.version;
/** The version this build is on (the newest release). */
export const CURRENT_VERSION = versionOf(RELEASES[0]);
