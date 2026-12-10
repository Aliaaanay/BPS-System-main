import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, titleAccent, sectionTitle, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThick, dividerThin, tableStyle, tableHeaderAccent, tableHeaderCell, tableCell, highlightRow, signatureBlockWide, signatureLine } from './utils/printStyles';

const CetakPengiriman = forwardRef((props, ref) => {
  const printRef = useRef();
  const [data, setData] = useState({});

  const handleDownloadPDF = async (pdfData) => {
    // Set data first to ensure it renders correctly before printing
    setData(pdfData || {});
    
    // We need to wait for state to update and render
    setTimeout(async () => {
      const element = printRef.current;
      if (!element) return;

      try {
        const canvas = await html2canvas(element, { scale: 2, useCORS: true });
        const imgData = canvas.toDataURL('image/png');
        
        // A4 Portrait dimensions in mm
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`Pengiriman_${pdfData?.no_transaksi || 'BPS'}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
      }
    }, 100); // short delay to allow React to flush the state update to the DOM
  };

  // Expose both handleDownloadPDF and downloadPDF to parent component
  // to ensure compatibility with existing code
  useImperativeHandle(ref, () => ({
    handleDownloadPDF,
    downloadPDF: handleDownloadPDF
  }));

  // Format tanggal
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // Get current Date for nomor dokumen
  const currentDate = new Date(data.tanggal || Date.now());
  const monthNames = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const month = monthNames[currentDate.getMonth()] || "I";
  const year = currentDate.getFullYear() || new Date().getFullYear();

  // Use defaults if empty
  const printData = {
    no_transaksi: data.no_transaksi || data.id || '...',
    tanggal: formatDate(data.tanggal),
    kepada: data.kepada || '-',
    alamat: data.alamat || '-',
    no_kendaraan: data.no_kendaraan || '-',
    sopir: data.sopir || '-',
    nama_barang: data.nama_barang || '-',
    no_po: data.no_po || '-',
    qty: data.qty || '-',
    keterangan: data.keterangan || '-',
    status: data.status || '-'
  };

  return (
    <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
      {/* A4 Container for PDF generation */}
      <div 
        ref={printRef}
        style={printWrapperA4}
      >
        {/* Kop Surat */}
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
        
        {/* Garis Pemisah (Ganda tebal-tipis) */}
        <div style={{ borderBottom: '3px solid #003366', marginBottom: '2px' }}></div>
        <div style={{ borderBottom: '1px solid #003366', marginBottom: '20px' }}></div>

        {/* Header Dokumen */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', textDecoration: 'underline' }}>LAPORAN PENGIRIMAN</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', fontWeight: 'bold' }}>No: {printData.no_transaksi}/BPS-PGR/{month}/{year}</p>
        </div>

        {/* Data Pengiriman (Dua Kolom) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '14px' }}>
          {/* Kolom Kiri */}
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '130px' }}>No. Transaksi</td>
                  <td style={documentMetaValue}>: {printData.no_transaksi}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Tanggal Pengiriman</td>
                  <td style={documentMetaValue}>: {printData.tanggal}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>No. Kendaraan</td>
                  <td style={documentMetaValue}>: {printData.no_kendaraan}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Nama Sopir</td>
                  <td style={documentMetaValue}>: {printData.sopir}</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          {/* Kolom Kanan */}
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px', verticalAlign: 'top' }}>Kepada</td>
                  <td style={documentMetaValue}>: {printData.kepada}</td>
                </tr>
                <tr>
                  <td style={{ ...documentMetaLabel, verticalAlign: 'top' }}>Alamat Tujuan</td>
                  <td style={documentMetaValue}>: {printData.alamat}</td>
                </tr>
                <tr>
                  <td style={{ ...documentMetaLabel, verticalAlign: 'top' }}>Status</td>
                  <td style={documentMetaValue}>: {printData.status}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Garis Pemisah */}
        <div style={{ borderBottom: '2px solid #003366', marginBottom: '20px' }}></div>

        {/* Tabel Detail Barang */}
        <div style={{ marginBottom: '20px' }}>
          <h3 style={sectionTitle}>DETAIL BARANG</h3>
          <table style={tableStyle}>
            <thead>
              <tr style={{ backgroundColor: '#ADD8E6', color: '#000' }}>
                <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'left', width: '35%' }}>Nama Barang</th>
                <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', width: '15%' }}>No. PO</th>
                <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'center', width: '10%' }}>Qty</th>
                <th style={{ border: '1px solid #000', padding: '8px', textAlign: 'left', width: '40%' }}>Keterangan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: '1px solid #000', padding: '8px' }}>{printData.nama_barang}</td>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center' }}>{printData.no_po}</td>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center' }}>{printData.qty}</td>
                <td style={{ border: '1px solid #000', padding: '8px' }}>{printData.keterangan}</td>
              </tr>
              {/* Empty rows filler */}
              {Array.from({ length: 3 }).map((_, i) => (
                <tr key={`empty-${i}`}>
                  <td style={{ border: '1px solid #000', padding: '8px', height: '28px' }}></td>
                  <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                  <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                  <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer & Tanda Tangan */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '30px', textAlign: 'center' }}>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 70px 0', fontWeight: 'bold' }}>Penerima,</p>
            <div style={signatureLine}></div>
          </div>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 70px 0', fontWeight: 'bold' }}>Sopir,</p>
            <div style={signatureLine}></div>
            {printData.sopir !== '-' && <p style={{ margin: '5px 0 0 0', fontSize: '12px' }}>({printData.sopir})</p>}
          </div>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 70px 0', fontWeight: 'bold' }}>Hormat Kami,</p>
            <div style={signatureLine}></div>
          </div>
        </div>

      </div>
    </div>
  );
});

export default CetakPengiriman;
