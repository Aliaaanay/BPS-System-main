import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { formatRupiah } from './utils/format';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, titleAccent, sectionTitle, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThick, dividerThin, tableStyle, tableHeaderAccent, tableHeaderCell, tableCell, highlightRow, signatureBlockWide, signatureLine } from './utils/printStyles';

const CetakRekapan = forwardRef((props, ref) => {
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
        pdf.save(`Rekapan_${pdfData?.bulan || 'BPS'}.pdf`);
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

  const printData = {
    nama_item: data.nama_item || '-',
    jumlah: formatCurrency(data.jumlah),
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
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', textDecoration: 'underline' }}>REKAPAN</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', fontWeight: 'bold' }}>Bulan: {printData.bulan}</p>
        </div>

        {/* Tabel Rekapan */}
        <table style={tableStyle}>
          <thead>
            <tr style={tableHeaderAccent}>
              <th style={{ ...tableHeaderCell, textAlign: 'left', width: '60%' }}>Nama Item</th>
              <th style={{ ...tableHeaderCell, textAlign: 'right', width: '40%' }}>Jumlah Nominal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ border: '1px solid #000', padding: '8px' }}>{printData.nama_item}</td>
              <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right', fontWeight: 'bold' }}>Rp {printData.jumlah}</td>
            </tr>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ border: '1px solid #000', padding: '8px', height: '28px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
              </tr>
            ))}
            <tr style={{ backgroundColor: '#e8f4f8', fontWeight: 'bold' }}>
              <td style={{ border: '1px solid #000', padding: '8px' }}>TOTAL</td>
              <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'right' }}>Rp {printData.jumlah}</td>
            </tr>
          </tbody>
        </table>

        {/* Footer */}
        <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'space-around', fontSize: '13px', textAlign: 'center' }}>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 60px 0', fontWeight: 'bold' }}>Dibuat oleh,</p>
            <div style={signatureLine}></div>
          </div>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 60px 0', fontWeight: 'bold' }}>Disetujui oleh,</p>
            <div style={signatureLine}></div>
          </div>
        </div>
      </div>
    </div>
  );
});

export default CetakRekapan;
