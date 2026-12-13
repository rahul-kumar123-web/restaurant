import { QRCodeSVG } from "qrcode.react";

function TableQR({ tableNumber }) {
  const menuUrl =
    `${window.location.origin}/menu?table=${tableNumber}`;

  return (
    <div className="table-qr">
      <h3>Table {tableNumber}</h3>

      <QRCodeSVG
        value={menuUrl}
        size={200}
        level="H"
      />

      <p>Scan to view menu and order</p>
    </div>
  );
}

export default TableQR;