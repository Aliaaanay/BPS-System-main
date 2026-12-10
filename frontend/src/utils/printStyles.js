export const printWrapperA4 = {
  width: '210mm',
  minHeight: '297mm',
  padding: '18mm 22mm',
  backgroundColor: '#ffffff',
  color: '#0f172a',
  fontFamily: 'Inter, Arial, sans-serif',
  boxSizing: 'border-box',
  boxShadow: '0 24px 70px rgba(15, 23, 42, 0.12)',
  borderRadius: '14px'
};

export const printWrapperA4Landscape = {
  width: '297mm',
  minHeight: '210mm',
  padding: '18mm 22mm',
  backgroundColor: '#ffffff',
  color: '#0f172a',
  fontFamily: 'Inter, Arial, sans-serif',
  boxSizing: 'border-box',
  boxShadow: '0 24px 70px rgba(15, 23, 42, 0.12)',
  borderRadius: '14px'
};

export const printHeader = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: '12px'
};

export const logoBox = {
  width: '88px',
  height: '88px',
  marginRight: '18px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '18px',
  background: '#eef2ff',
  boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.8)'
};

export const titleAccent = {
  height: '4px',
  width: '100%',
  backgroundColor: '#4f46e5',
  margin: '12px 0 22px 0',
  borderRadius: '6px'
};

export const documentTitle = {
  margin: 0,
  fontSize: '24px',
  fontWeight: '800',
  color: '#0f172a'
};

export const documentSubtitle = {
  margin: '6px 0 0 0',
  fontSize: '13px',
  color: '#475569',
  lineHeight: '1.6'
};

export const documentAddressLine = {
  margin: '2px 0',
  fontSize: '12px',
  color: '#475569'
};

export const sectionTitle = {
  margin: '0 0 10px 0',
  fontSize: '15px',
  fontWeight: '700',
  color: '#0f172a'
};

export const sectionHeading = {
  margin: '0 0 10px 0',
  fontSize: '13px',
  fontWeight: '700',
  color: '#0f172a',
  borderTop: '2px solid #003366',
  paddingTop: '10px'
};

export const detailSection = {
  marginBottom: '20px',
  fontSize: '13px',
  lineHeight: '1.6'
};

export const noteText = {
  fontSize: '12px',
  fontStyle: 'italic',
  marginBottom: '30px',
  color: '#334155'
};

export const documentMetaTable = {
  width: '100%',
  borderCollapse: 'collapse',
  marginBottom: '20px',
  fontSize: '13px'
};

export const documentMetaLabel = {
  padding: '4px 10px 4px 0',
  color: '#334155',
  verticalAlign: 'top'
};

export const documentMetaValue = {
  color: '#0f172a'
};

export const dividerThick = {
  borderBottom: '3px solid #003366',
  marginBottom: '2px'
};

export const dividerThin = {
  borderBottom: '1px solid #003366',
  marginBottom: '20px'
};

export const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginBottom: '20px',
  fontSize: '13px'
};

export const tableHeaderAccent = {
  backgroundColor: '#e0e7ff',
  color: '#0f172a'
};

export const tableHeaderCell = {
  border: '1px solid rgba(15, 23, 42, 0.12)',
  padding: '10px',
  backgroundColor: '#eef2ff',
  fontWeight: '700'
};

export const tableCell = {
  border: '1px solid rgba(15, 23, 42, 0.12)',
  padding: '10px'
};

export const tableDataCell = {
  border: '1px solid rgba(15, 23, 42, 0.12)',
  padding: '10px'
};

export const tableDataCellCenter = {
  ...tableDataCell,
  textAlign: 'center'
};

export const tableDataCellRight = {
  ...tableDataCell,
  textAlign: 'right'
};

export const highlightRow = {
  backgroundColor: '#f8fbff'
};

export const signatureLine = {
  width: '200px',
  marginTop: '10px',
  borderBottom: '1px solid #0f172a'
};

export const signatureBlock = {
  marginTop: '40px',
  textAlign: 'center'
};

export const signatureBlockWide = {
  width: '30%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center'
};

export const footerSign = {
  width: '80%',
  borderBottom: '1px solid #0f172a',
  marginTop: '50px'
};
