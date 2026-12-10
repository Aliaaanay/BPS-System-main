import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { formatRupiah } from './utils/format';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, titleAccent, sectionTitle, tableStyle, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThin, tableHeaderCell, tableCell, highlightRow, signatureBlock, signatureLine } from './utils/printStyles';

const CetakFaktur = forwardRef((props, ref) => {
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
        pdf.save(`Faktur_${pdfData?.no_faktur || 'BPS'}.pdf`);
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

  const currentDate = new Date(data.tanggal_terbit || Date.now());
  const monthNames = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const month = monthNames[currentDate.getMonth()] || "I";
  const year = currentDate.getFullYear() || new Date().getFullYear();

  const printData = {
    no_faktur: data.no_faktur || '-',
    tanggal_terbit: formatDate(data.tanggal_terbit),
    customer: data.customer || '-',
    item: data.item || '-',
    no_po: data.no_po || '-',
    qty: data.qty || '-',
    harga: formatCurrency(data.harga),
    total: formatCurrency(data.total),
    tanggal_bayar: formatDate(data.tanggal_bayar),
    jumlah_bayar: formatCurrency(data.jumlah_bayar),
    sisa_tagihan: formatCurrency(data.sisa_tagihan)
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
        </div>
        <div style={titleAccent}></div>

        {/* Header Info */}
        <div style={{ padding: '0 6px', marginBottom: '20px' }}>
          <h1 style={documentTitle}>PT. BINTANG PLASTIK SEMPURNA</h1>
          <p style={documentSubtitle}>Spesialis Plastic Injection & Molding</p>
          <p style={documentSubtitle}>Jl. Pertamina No.09 Kp. Ciapus RT.002 RW.005 Desa Panongan</p>
          <p style={documentSubtitle}>Kecamatan Panongan Kabupaten Tangerang - Banten</p>
          <p style={documentSubtitle}>Telp: 021-12345678 | Email: info@bintangplastiksempurna.com</p>
        </div>

        <div style={dividerThin}></div>

        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <h2 style={sectionTitle}>FAKTUR</h2>
          <p style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#475569', fontWeight: 600 }}>No: {printData.no_faktur}/BPS-FK/{month}/{year}</p>
        </div>

        {/* Data Faktur */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '13px' }}>
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '120px' }}>Tanggal Terbit</td>
                  <td style={documentMetaValue}>: {printData.tanggal_terbit}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Customer</td>
                  <td style={documentMetaValue}>: {printData.customer}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px' }}>Tanggal Bayar</td>
                  <td style={documentMetaValue}>: {printData.tanggal_bayar}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Tabel */}
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={{ ...tableHeaderCell, textAlign: 'left' }}>Item</th>
              <th style={{ ...tableHeaderCell, textAlign: 'center', width: '10%' }}>No PO</th>
              <th style={{ ...tableHeaderCell, textAlign: 'center', width: '8%' }}>Qty</th>
              <th style={{ ...tableHeaderCell, textAlign: 'right', width: '12%' }}>Harga</th>
              <th style={{ ...tableHeaderCell, textAlign: 'right', width: '12%' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={tableCell}>{printData.item}</td>
              <td style={{ ...tableCell, textAlign: 'center' }}>{printData.no_po}</td>
              <td style={{ ...tableCell, textAlign: 'center' }}>{printData.qty}</td>
              <td style={{ ...tableCell, textAlign: 'right' }}>Rp {printData.harga}</td>
              <td style={{ ...tableCell, textAlign: 'right' }}>Rp {printData.total}</td>
            </tr>
            {Array.from({ length: 3 }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ border: '1px solid #000', padding: '8px', height: '24px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary */}
        <div style={{ marginBottom: '20px', fontSize: '13px', textAlign: 'right' }}>
          <table style={{ marginLeft: 'auto', borderCollapse: 'collapse', width: '40%' }}>
            <tbody>
              <tr style={highlightRow}>
                <td style={{ ...tableCell, padding: '8px 20px 8px 0', fontWeight: '700' }}>Jumlah Bayar</td>
                <td style={{ ...tableCell, textAlign: 'right', fontWeight: '700' }}>Rp {printData.jumlah_bayar}</td>
              </tr>
              <tr>
                <td style={{ ...tableCell, padding: '8px 20px 8px 0', fontWeight: '700' }}>Sisa Tagihan</td>
                <td style={{ ...tableCell, textAlign: 'right', fontWeight: '700' }}>Rp {printData.sisa_tagihan}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={signatureBlock}>
          <p style={{ margin: '0 0 60px 0', fontWeight: '700' }}>Hormat Kami</p>
          <div style={signatureLine}></div>
        </div>
      </div>
    </div>
  );
});

export default CetakFaktur;
