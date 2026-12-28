import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Indic3D';

export default function Image() {
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', height: '100%', padding: 80, background: '#23306b', color: '#fbf6ec' }}>
      <div style={{ fontSize: 130, color: '#f2a900' }}>Indic3D</div>
      <div style={{ fontSize: 44 }}>Indian assets for VFX and 3D</div>
    </div>, size);
}
