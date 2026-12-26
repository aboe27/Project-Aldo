// Nama toko, alamat, dan kepala struk, dipakai di halaman Kasir dan Keuangan
window.STORE_NAME = 'DUNSANAK JAYA';
window.STORE_ADDRESS = 'Jalan Taman Asri Lama No.108, RT.06/RW.08, Cipadu, Larangan';

// Logo hitam-putih langsung di dalam struk, supaya tetap tercetak di printer kasir
const RECEIPT_LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="26 6 348 238" width="72" height="49" style="display: block; margin: 0 auto 6px;"><path d="M34 82Q72 140 134 164L185 236H98Q84 150 34 82ZM200 14Q216 100 250 168L200 236L150 168Q184 100 200 14Z" fill="#000"/><path d="M34 82Q72 140 134 164L185 236H98Q84 150 34 82Z" transform="matrix(-1 0 0 1 400 0)" fill="none" stroke="#000" stroke-width="8" stroke-linejoin="round"/></svg>`;

window.receiptHeader = function receiptHeader(reference, date, cashier) {
    return `
            <div style="text-align: center; margin-bottom: 16px;">
                ${RECEIPT_LOGO}
                <h3 style="margin:0; font-size: 16px; font-weight: bold;">${window.STORE_NAME}</h3>
                <p style="margin:0; font-size: 12px; color: #666;">Toko Plastik dan Bahan Kue</p>
                <p style="margin:0; font-size: 12px; color: #666;">${window.STORE_ADDRESS}</p>
                <div style="border-bottom: 1px dashed #ccc; margin: 8px 0;"></div>
                <p style="margin:0; font-size: 12px; text-align: left;">No. Ref: ${esc(reference)}</p>
                <p style="margin:0; font-size: 12px; text-align: left;">Tgl: ${date}</p>
                ${cashier ? `<p style="margin:0; font-size: 12px; text-align: left;">Kasir: ${esc(cashier)}</p>` : ''}
                <div style="border-bottom: 1px dashed #ccc; margin: 8px 0;"></div>
            </div>`;
};
