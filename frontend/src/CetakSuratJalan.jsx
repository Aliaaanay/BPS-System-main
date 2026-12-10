import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, titleAccent, sectionTitle, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThick, dividerThin, tableStyle, tableHeaderAccent, tableHeaderCell, tableCell, highlightRow, signatureBlockWide, signatureLine } from './utils/printStyles';

const CetakSuratJalan = forwardRef((props, ref) => {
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
        pdf.save(`Surat_Jalan_${pdfData?.no_surat_jalan || 'BPS'}.pdf`);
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

  // Parse items from the flat database structure from App.jsx if needed
  const items = [];
  if (data.nama_barang_1) {
    items.push({
      nama_barang: data.nama_barang_1,
      no_po: data.no_po || '-', // Default NO PO if not in schema
      qty: data.qty_1,
      keterangan: data.keterangan_1
    });
  } else if (data.items && Array.isArray(data.items)) {
    items.push(...data.items);
  }

  // Get current Date for No_Surat
  const currentDate = new Date(data.tanggal || Date.now());
  const monthNames = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const month = monthNames[currentDate.getMonth()] || "I";
  const year = currentDate.getFullYear() || new Date().getFullYear();

  // Use defaults if empty
  const printData = {
    no_surat: data.no_surat_jalan || data.id || '...',
    tanggal: data.tanggal || '-',
    kepada_yth: data.kepada || '-',
    alamat: data.alamat_tujuan || data.alamat || '-',
    no_kendaraan: data.no_kendaraan || '-',
    nama_sopir: data.nama_sopir || data.sopir || '-',
    items: items.length > 0 ? items : [
      { nama_barang: '-', no_po: '-', qty: '-', keterangan: '-' },
    ]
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
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', textDecoration: 'underline' }}>SURAT JALAN</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', fontWeight: 'bold' }}>No: {printData.no_surat}/BPS-SJ/{month}/{year}</p>
        </div>

        {/* Data Pengiriman (Dua Kolom) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', fontSize: '14px' }}>
          {/* Kolom Kiri */}
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px' }}>Tanggal Kirim</td>
                  <td style={documentMetaValue}>: {printData.tanggal}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>No. Kendaraan</td>
                  <td style={documentMetaValue}>: {printData.no_kendaraan}</td>
                </tr>
                <tr>
                  <td style={documentMetaLabel}>Nama Sopir</td>
                  <td style={documentMetaValue}>: {printData.nama_sopir}</td>
                </tr>
              </tbody>
            </table>
          </div>
          
          {/* Kolom Kanan */}
          <div style={{ width: '48%' }}>
            <table style={documentMetaTable}>
              <tbody>
                <tr>
                  <td style={{ ...documentMetaLabel, width: '100px', verticalAlign: 'top' }}>Kepada Yth</td>
                  <td style={documentMetaValue}>: {printData.kepada_yth}</td>
                </tr>
                <tr>
                  <td style={{ ...documentMetaLabel, verticalAlign: 'top' }}>Alamat Tujuan</td>
                  <td style={documentMetaValue}>: {printData.alamat}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Tabel Barang */}
        <table style={tableStyle}>
          <thead>
            <tr style={tableHeaderAccent}>
              <th style={{ ...tableHeaderCell, textAlign: 'center', width: '5%' }}>No</th>
              <th style={{ ...tableHeaderCell, textAlign: 'left', width: '40%' }}>Nama Barang</th>
              <th style={{ ...tableHeaderCell, textAlign: 'center', width: '20%' }}>No. PO</th>
              <th style={{ ...tableHeaderCell, textAlign: 'center', width: '10%' }}>Qty</th>
              <th style={{ ...tableHeaderCell, textAlign: 'left', width: '25%' }}>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {printData.items.map((item, index) => (
              <tr key={index}>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center' }}>{index + 1}</td>
                <td style={{ border: '1px solid #000', padding: '8px' }}>{item.nama_barang}</td>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center' }}>{item.no_po || '-'}</td>
                <td style={{ border: '1px solid #000', padding: '8px', textAlign: 'center' }}>{item.qty}</td>
                <td style={{ border: '1px solid #000', padding: '8px' }}>{item.keterangan || '-'}</td>
              </tr>
            ))}
            {/* Empty rows filler for minimum height */}
            {Array.from({ length: Math.max(0, 5 - printData.items.length) }).map((_, i) => (
              <tr key={`empty-${i}`}>
                <td style={{ border: '1px solid #000', padding: '8px', height: '28px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
                <td style={{ border: '1px solid #000', padding: '8px' }}></td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {/* Catatan Kaki */}
        <p style={{ fontSize: '12px', fontStyle: 'italic', marginBottom: '30px' }}>
          * Barang sudah diterima dalam keadaan baik dan cukup.
        </p>

        {/* Footer & Tanda Tangan */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginTop: '20px', textAlign: 'center' }}>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 80px 0' }}>Penerima,</p>
            <div style={signatureLine}></div>
          </div>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 80px 0' }}>Sopir,</p>
            <div style={signatureLine}></div>
            {printData.nama_sopir !== '-' && <p style={{ margin: '5px 0 0 0' }}>({printData.nama_sopir})</p>}
          </div>
          <div style={signatureBlockWide}>
            <p style={{ margin: '0 0 80px 0' }}>Hormat Kami,</p>
            <div style={signatureLine}></div>
          </div>
        </div>

      </div>
    </div>
  );
});

export default CetakSuratJalan;