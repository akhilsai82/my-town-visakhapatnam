import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface Props {
  text: string;
  size: [number, number];
  position: [number, number, number];
  rotationY?: number;
  bg: string;
  fg: string;
}

/** Flat lettering drawn to a canvas, so signs need no font files or network. */
export function Sign({ text, size, position, rotationY = 0, bg, fg }: Props) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.height = 128;
    c.width = Math.round((128 * size[0]) / size[1]);
    const g = c.getContext('2d')!;
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#1e1e1e';
    g.lineWidth = 8;
    g.strokeRect(4, 4, c.width - 8, c.height - 8);
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 78px "Arial Narrow", Arial, sans-serif';
    g.fillText(text, c.width / 2, 70, c.width - 44);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [text, size[0], size[1], bg, fg]);
  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={position} rotation-y={rotationY}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}
