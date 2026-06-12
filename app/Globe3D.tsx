"use client";
import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Sphere, Line, Html } from "@react-three/drei";
import * as THREE from "three";
import { catColors } from "../lib/utils";

function Starfield() {
  const ref = useRef<THREE.Points>(null!);
  const arr = useMemo(() => {
    const a = new Float32Array(200 * 3);
    for (let i = 0; i < 200; i++) {
      const r = 3 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      a[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      a[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      a[i * 3 + 2] = r * Math.cos(phi);
    }
    return a;
  }, []);
  useFrame(() => { if (ref.current) { ref.current.rotation.y += 0.0001; ref.current.rotation.x += 0.00005; } });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[arr, 3]} /></bufferGeometry>
      <pointsMaterial size={0.012} color="#aaccff" opacity={0.6} transparent sizeAttenuation />
    </points>
  );
}

function Atmosphere() {
  return (
    <Sphere args={[1.35, 64, 64]}>
      <meshBasicMaterial color="#8899cc" opacity={0.04} transparent side={THREE.BackSide} />
    </Sphere>
  );
}

function ThoughtNodes({ thoughts, onSelect, zoom, pinnedIds }: { thoughts: any[]; onSelect: (t: any) => void; zoom: number; pinnedIds: string[] }) {
  const groupRef = useRef<THREE.Group>(null!);
  const [hovered, setHovered] = useState<string | null>(null);

  useFrame(() => {
    if (groupRef.current && !hovered) groupRef.current.rotation.y += 0.0005;
  });

  const lift = Math.max(0, Math.min(1, (zoom - 2.2) / 2.2));
  const globeRadius = 1.22;

  const surfacePoints = useMemo(() => {
    return thoughts.map((_, i) => {
      const phi = Math.acos(-1 + (2 * i) / Math.max(thoughts.length, 1));
      const theta = Math.sqrt(Math.max(thoughts.length, 1) * Math.PI) * phi;
      return new THREE.Vector3(
        globeRadius * Math.cos(theta) * Math.sin(phi),
        globeRadius * Math.sin(theta) * Math.sin(phi),
        globeRadius * Math.cos(phi)
      );
    });
  }, [thoughts]);

  const liftedPoints = useMemo(() => {
    return surfacePoints.map((p, i) => {
      const isPinned = pinnedIds.includes(thoughts[i]?.id);
      const extraLift = isPinned ? 0.15 : 0;
      return p.clone().multiplyScalar(1 + lift * 0.55 + extraLift);
    });
  }, [surfacePoints, lift, pinnedIds, thoughts]);

  const connections = useMemo(() => {
    if (lift < 0.08) return [];
    return surfacePoints.map((s, i) => [s.clone(), liftedPoints[i].clone()] as [THREE.Vector3, THREE.Vector3]);
  }, [surfacePoints, liftedPoints, lift]);

  return (
    <group ref={groupRef}>
      {connections.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color={pinnedIds.includes(thoughts[i]?.id) ? "#ffcc88" : "#ffffff"} opacity={lift * (pinnedIds.includes(thoughts[i]?.id) ? 0.3 : 0.12)} transparent lineWidth={0.3} />
      ))}
      {liftedPoints.map((pos, i) => {
        const t = thoughts[i];
        if (!t) return null;
        const isPinned = pinnedIds.includes(t.id);
        const color = isPinned ? "#FFD700" : (catColors[t.category] || "#999");
        const isHovered = hovered === t.id;
        const size = isPinned ? 0.065 : (isHovered ? 0.07 : 0.045);
        return (
          <group key={t.id}>
            <mesh
              position={pos}
              onClick={(e) => { e.stopPropagation(); onSelect(t); }}
              onPointerOver={() => { setHovered(t.id); document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { setHovered(null); document.body.style.cursor = "auto"; }}
            >
              <sphereGeometry args={[size, 28, 28]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isPinned ? 1.5 : (isHovered ? 1 : 0.4)} roughness={0.2} metalness={0.1} />
            </mesh>
            <mesh position={pos}>
              <sphereGeometry args={[size * 2.2, 16, 16]} />
              <meshBasicMaterial color={color} opacity={isPinned ? 0.25 : (isHovered ? 0.2 : lift * 0.12)} transparent />
            </mesh>
            {isPinned && (
              <Html position={[pos.x * 1.15, pos.y * 1.15, pos.z * 1.15]} center style={{ pointerEvents: "none" }}>
                <div style={{ fontSize: "8px", color: "#FFD700", textShadow: "0 0 8px #FFD700" }}>★</div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

function GlobeSurface({ zoom }: { zoom: number }) {
  const lift = Math.max(0, Math.min(1, (zoom - 2.2) / 2.2));
  return (
    <>
      <Sphere args={[1.2, 80, 80]}>
        <meshPhysicalMaterial color="#d8e0f0" roughness={0.2} metalness={0.03} transparent opacity={0.12} clearcoat={1} clearcoatRoughness={0.15} />
      </Sphere>
      <Sphere args={[1.21, 50, 50]}>
        <meshBasicMaterial color="#c0c8e0" opacity={0.05 + lift * 0.02} transparent wireframe />
      </Sphere>
      {[-0.7, -0.35, 0, 0.35, 0.7].map(y => (
        <mesh key={y} position={[0, y * 1.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.sqrt(1.21 * 1.21 - (y * 1.21) * (y * 1.21)) - 0.003, Math.sqrt(1.21 * 1.21 - (y * 1.21) * (y * 1.21)) + 0.003, 80]} />
          <meshBasicMaterial color="#b0c0e0" opacity={0.03} transparent side={THREE.DoubleSide} />
        </mesh>
      ))}
    </>
  );
}

function ZoomDetector({ onZoom }: { onZoom: (z: number) => void }) {
  const { camera } = useThree();
  useFrame(() => onZoom(camera.position.length()));
  return null;
}

export default function Globe3D({ thoughts, onSelect, pinnedIds }: { thoughts: any[]; onSelect: (t: any) => void; pinnedIds: string[] }) {
  const [zoom, setZoom] = useState(2.8);
  return (
    <div style={{ width: "100%", height: "500px", borderRadius: "20px", overflow: "hidden", background: "radial-gradient(ellipse at center, #1a1c30 0%, #10121e 45%, #080810 100%)", marginBottom: "20px", position: "relative", border: "1px solid rgba(255,255,255,0.03)" }}>
      <Canvas camera={{ position: [0, 0.1, 2.8], fov: 44 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[5, 4, 5]} intensity={0.7} color="#f0e8dc" />
        <pointLight position={[-4, -2, -4]} intensity={0.4} color="#c0c8f0" />
        <pointLight position={[0, -5, 3]} intensity={0.3} color="#a0b8d8" />
        <Starfield />
        <Atmosphere />
        <GlobeSurface zoom={zoom} />
        <ThoughtNodes thoughts={thoughts} onSelect={onSelect} zoom={zoom} pinnedIds={pinnedIds} />
        <ZoomDetector onZoom={setZoom} />
        <OrbitControls enableZoom={true} enablePan={false} minDistance={1.3} maxDistance={6} autoRotate autoRotateSpeed={0.3} zoomSpeed={1.1} dampingFactor={0.06} />
      </Canvas>
      <div style={{ position: "absolute", bottom: "10px", left: "50%", transform: "translateX(-50%)", color: "rgba(255,255,255,0.2)", fontSize: "11px", pointerEvents: "none", letterSpacing: "0.5px" }}>
        Scroll zoom · Drag spin · Gold = pinned
      </div>
    </div>
  );
}