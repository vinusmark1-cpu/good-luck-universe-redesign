import React, { useRef, useState } from 'react';
import { useUniverseStore } from '../../store/useUniverseStore';

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  spotColor?: string;
  children: React.ReactNode;
}

export function TiltCard({
  spotColor = 'rgba(227, 179, 104, 0.2)',
  className = '',
  style,
  children,
  ...rest
}: TiltCardProps) {
  const reducedMotion = useUniverseStore((s) => s.reducedMotion);
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg)');
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y / rect.height) - 0.5) * -6.5;
    const ry = ((x / rect.width) - 0.5) * 6.5;
    setTransform(`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`);
    setSpot({ x, y, active: true });
  };

  const handleLeave = () => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg)');
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative transition-transform duration-200 will-change-transform ${className}`}
      style={{
        ...style,
        transform: reducedMotion ? undefined : transform,
      }}
      {...rest}
    >
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 rounded-[inherit]"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(340px circle at ${spot.x}px ${spot.y}px, ${spotColor}, transparent 65%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
