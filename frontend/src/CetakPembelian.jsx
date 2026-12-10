import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { formatRupiah } from './utils/format';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, titleAccent, sectionTitle, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThick, dividerThin, tableStyle, tableHeaderAccent, tableHeaderCell, tableCell, highlightRow, signatureBlockWide, signatureLine } from './utils/printStyles';

const CetakPembelian = forwardRef((props, ref) => {
  const printRef = useRef();
  const [data, setData] = useState({});

  const handleDownloadPDF = async (pdfData) => {
    setData(pdfData || {});
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) return;

      try {
        const canvas = await html2canvas(element, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`Pembelian_${pdfData?.no_po || 'BPS'}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
      }
    }, 100);
  };

  useImperativeHandle(ref, () => ({
    handleDownloadPDF,
    downloadPDF: handleDownloadPDF
  }));

  const formatCurrency = (value) => {
    if (value === undefined || value === null || value === '') return '0';
    return formatRupiah(value).replace(/^Rp\s?/, '');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const currentDate = new Date(data.tanggal_kirim || Date.now());
  const monthNames = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const month = monthNames[currentDate.getMonth()] || "I";
  const year = currentDate.getFullYear() || new Date().getFullYear();

  const printData = {
    sumber_data: data.sumber_data || '-',
    tanggal_kirim: formatDate(data.tanggal_kirim),
    item: data.item || '-',
    warna: data.warna || '-',
    no_po: data.no_po || '-',
    qty_kg: data.qty_kg || '-',
    harga: formatCurrency(data.harga),
    total_harga: formatCurrency(data.total_harga),
    tanggal_bayar: formatDate(data.tanggal_bayar),
    jumlah_bayar: formatCurrency(data.jumlah_bayar),
    keterangan_status: data.keterangan_status || '-',
    bulan: data.bulan || '-'
  };

  return (
    <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
      <div ref={printRef} style={printWrapperA4}>
        {/* Header */}
        <div style={printHeader}>
          <div style={logoBox}>
            <svg viewBox="0 0 200 280" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
              <polygon points="100,30 170,220 30,220" fill="none" stroke="#0052CC" strokeWidth="12" strokeLinejoin="round"/>
              <line x1="100" y1="30" x2="100" y2="150" stroke="#0052CC" strokeWidth="8" strokeLinecap="round"/>
              <polygon points="100,150 130,190 70,190" fill="#0052CC"/>
              <path d="M 70 190 Q 100 210 130 190" stroke="#0052CC" strokeWidth="8" fill="none" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h1 style={documentTitle}>PT. BINTANG PLASTIK SEMPURNA</h1>
            <p style={documentSubtitle}>Spesialis Plastic Injection & Molding</p>
            <p style={{ margin: '2px 0', fontSize: '12px' }}>Jl. Pertamina No.09 Kp. Ciapus RT.002 RW.005 Desa Panongan</p>
            <p style={{ margin: '2px 0', fontSize: '12px' }}>Kecamatan Panongan Kabupaten Tangerang - Banten</p>
            <p style={{ margin: '2px 0', fontSize: '12px' }}>Telp: 021-12345678 | Email: info@bintangplastiksempurna.com</p>
          </div>
        </div>
        <div style={dividerThick}></div>
        <div style={dividerThin}></div>

        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', textDecoration: 'underline' }}>LAPORAN PEMBELIAN BAHAN</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', fontWeight: 'bold' }}>No: {printData.no_po}/BPS-PB/{month}/{year}</p>
        </div>

        {/* Data Pembelian */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '13px' }}>
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px' }}>Sumber Data</td>
                  <td style={documentMetaValue}>: {printData.sumber_data}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Tanggal Kirim</td>
                  <td style={documentMetaValue}>: {printData.tanggal_kirim}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Item/Bahan</td>
                  <td style={documentMetaValue}>: {printData.item}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Warna</td>
                  <td style={documentMetaValue}>: {printData.warna}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px' }}>No. PO</td>
                  <td style={documentMetaValue}>: {printData.no_po}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Bulan</td>
                  <td style={documentMetaValue}>: {printData.bulan}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Qty (KG)</td>
                  <td style={documentMetaValue}>: {printData.qty_kg}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Status</td>
                  <td style={documentMetaValue}>: {printData.keterangan_status}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Tabel */}
        <table style={tableStyle}>
          <thead>
            <tr style={tableHeaderAccent}>
              <th style={{ ...tableHeaderCell, textAlign: 'left' }}>Deskripsi</th>
              <th style={{ ...tableHeaderCell, textAlign: 'right', width: '15%' }}>Harga Satuan</th>
              <th style={{ ...tableHeaderCell, textAlign: 'right', width: '15%' }}>Total Harga</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #000', padding: '8px' }}>{printData.item} ({printData.warna})</td>
              <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right' }}>Rp {printData.harga}</td>
              <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right' }}>Rp {printData.total_harga}</td>
            </tr>
            {Array.from({ length: 3 }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ border: '1px solid #000', padding: '8px', height: '24px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div style={{ marginBottom: '20px', fontSize: '13px', textAlign: 'right' }}>
          <table style={{ marginLeft: 'auto', borderCollapse: 'collapse', width: '35%' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px 20px 4px 0', fontWeight: 'bold' }}>Total:</td>
                <td style={{ textAlign: 'right', fontWeight: 'bold', borderBottom: '1px solid #000', padding: '4px' }}>Rp {printData.total_harga}</td>
              </tr>
              <tr>
                <td style={{ padding: '4px 20px 4px 0', fontWeight: 'bold' }}>Terbayar:</td>
                <td style={{ textAlign: 'right', fontWeight: 'bold', padding: '4px' }}>Rp {printData.jumlah_bayar}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={signatureBlockWide}>
          <p style={{ margin: '0 0 60px 0', fontWeight: 'bold' }}>Hormat Kami,</p>
          <div style={signatureLine}></div>
        </div>
      </div>
    </div>
  );
});

export default CetakPembelian;
