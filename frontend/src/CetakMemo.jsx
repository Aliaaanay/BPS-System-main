import React, { useRef, useImperativeHandle, forwardRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { printWrapperA4, printHeader, logoBox, documentTitle, documentSubtitle, documentAddressLine, sectionTitle, sectionHeading, detailSection, documentMetaTable, documentMetaLabel, documentMetaValue, dividerThick, dividerThin, tableStyle, tableHeaderAccent, tableHeaderCell, tableCell, tableDataCell, tableDataCellCenter, highlightRow, signatureBlock, signatureLine } from './utils/printStyles';

const CetakMemo = forwardRef((props, ref) => {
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
        pdf.save(`Memo_${pdfData?.nomor_memo || 'BPS'}.pdf`);
      } catch (error) {
        console.error('Error generating PDF:', error);
      }
    }, 100);
  };

  useImperativeHandle(ref, () => ({
    handleDownloadPDF,
    downloadPDF: handleDownloadPDF
  }));

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const printData = {
    nomor_memo: data.nomor_memo || '-',
    tanggal_memo: formatDate(data.tanggal_memo),
    kepada: data.kepada || '-',
    cc_kepada: data.cc_kepada || '-',
    nama_pembawa: data.nama_pembawa || '-',
    no_mobil: data.no_mobil || '-',
    jenis_mobil: data.jenis_mobil || '-',
    isi_memo: data.isi_memo || '-',
    rincian_barang: data.rincian_barang || '-',
    pengirim: data.pengirim || '-'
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
            <p style={documentAddressLine}>Jl. Pertamina No.09 Kp. Ciapus RT.002 RW.005 Desa Panongan</p>
            <p style={documentAddressLine}>Kecamatan Panongan Kabupaten Tangerang - Banten</p>
            <p style={documentAddressLine}>Telp: 021-12345678 | Email: info@bintangplastiksempurna.com</p>
          </div>
        </div>
        <div style={dividerThick}></div>
        <div style={dividerThin}></div>

        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold', textDecoration: 'underline' }}>MEMO</h2>
          <p style={{ margin: '5px 0 0 0', fontSize: '14px', fontWeight: 'bold' }}>No: {printData.nomor_memo}</p>
        </div>

        {/* Memo Header */}
        <table style={documentMetaTable}>
          <tbody>
            <tr>
              <td style={{ ...documentMetaLabel, width: '150px' }}>Tanggal</td>
              <td style={documentMetaValue}>: {printData.tanggal_memo}</td>
            </tr>
            <tr>
              <td style={documentMetaLabel}>Kepada</td>
              <td style={documentMetaValue}>: {printData.kepada}</td>
            </tr>
            <tr>
              <td style={documentMetaLabel}>CC</td>
              <td style={documentMetaValue}>: {printData.cc_kepada}</td>
            </tr>
            <tr>
              <td style={documentMetaLabel}>Dari</td>
              <td style={documentMetaValue}>: {printData.pengirim}</td>
            </tr>
          </tbody>
        </table>

        <div style={dividerThin}></div>

        {/* Isi Memo */}
        <div style={detailSection}>
          <h3 style={sectionHeading}>ISI MEMO:</h3>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}>{printData.isi_memo}</p>
        </div>

        {/* Rincian Barang */}
        <div style={detailSection}>
          <h3 style={sectionHeading}>RINCIAN BARANG:</h3>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap', wordWrap: 'break-word' }}>{printData.rincian_barang}</p>
        </div>

        {/* Transportasi */}
        <div style={detailSection}>
          <h3 style={sectionHeading}>DATA TRANSPORTASI:</h3>
          <table style={documentMetaTable}>
            <tbody>
              <tr>
                <td style={{ ...documentMetaLabel, width: '150px' }}>Nama Pembawa</td>
                <td style={documentMetaValue}>: {printData.nama_pembawa}</td>
              </tr>
              <tr>
                <td style={documentMetaLabel}>No Mobil</td>
                <td style={documentMetaValue}>: {printData.no_mobil}</td>
              </tr>
              <tr>
                <td style={documentMetaLabel}>Jenis Mobil</td>
                <td style={documentMetaValue}>: {printData.jenis_mobil}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div style={signatureBlock}>
          <p style={{ margin: '0 0 60px 0', fontWeight: 'bold' }}>Hormat Kami,</p>
          <div style={signatureLine}></div>
          <p style={{ margin: '10px 0 0 0', fontSize: '12px' }}>{printData.pengirim}</p>
        </div>
      </div>
    </div>
  );
});

export default CetakMemo;
