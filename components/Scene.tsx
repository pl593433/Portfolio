import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, Shape, BufferAttribute } from "three";
import { MeshGradient } from "@paper-design/shaders-react";
function Object3D({ sigma }: { sigma: boolean }) {
  const ref = useRef<Group>(null!);
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(-1, 1.2);
    for (const [x, y] of [
      [0.98, 1.2],
      [0.98, 0.87],
      [-0.3, 0.87],
      [0.46, 0],
      [-0.3, -0.87],
      [0.98, -0.87],
      [0.98, -1.2],
      [-1, -1.2],
      [-1, -1.05],
      [-0.04, 0],
      [-1, 1.05],
    ])
      s.lineTo(x, y);
    s.closePath();
    return s;
  }, []);
  const count = matchMedia("(max-width:760px)").matches ? 1800 : 3600;
  const initial = useMemo(() => new Float32Array(count * 3), [count]);
  const attr = useRef<BufferAttribute>(null);
  useFrame(({ clock, pointer, camera, viewport }) => {
    const t = clock.elapsedTime;
    camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.05;
    camera.position.y += (pointer.y * 0.55 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
    ref.current.rotation.y = Math.sin(t * 0.6) * 0.23 + pointer.x * 0.18;
    ref.current.scale.setScalar(Math.min(1, viewport.width / (sigma ? 3 : 8)));
    if (sigma || !attr.current) return;
    const pos = attr.current.array;
    for (let i = 0; i < count; i++) {
      const x = (i % 150) / 149,
        z = Math.floor(i / 150) / (count / 150);
      pos[3 * i] = (x - 0.5) * 7.6;
      pos[3 * i + 1] =
        Math.sin(x * 17 + z * 4 + t + pointer.x) *
        Math.sin(x * Math.PI) ** 2 *
        (1.35 - z * 0.6 + pointer.y * 0.4);
      pos[3 * i + 2] = z * 1.5 - 0.75;
    }
    attr.current.needsUpdate = true;
  });
  return (
    <group ref={ref}>
      {sigma ? (
        <mesh>
          <extrudeGeometry
            args={[
              shape,
              {
                depth: 0.2,
                bevelSize: 0.045,
                bevelThickness: 0.045,
                bevelSegments: 4,
              },
            ]}
          />
          <meshStandardMaterial
            metalness={0.75}
            roughness={0.25}
            color="#ddd"
          />
        </mesh>
      ) : (
        <points frustumCulled={false}>
          <bufferGeometry>
            <bufferAttribute
              ref={attr}
              attach="attributes-position"
              args={[initial, 3]}
            />
          </bufferGeometry>
          <pointsMaterial color="#fff" size={0.021} />
        </points>
      )}
    </group>
  );
}
export default function Scene({
  sigma,
  shaders,
}: {
  sigma: boolean;
  shaders: boolean;
}) {
  return (
    <div className="scene" aria-hidden="true">
      {sigma && shaders && (
        <MeshGradient
          style={{ position: "absolute", inset: 0 }}
          colors={["#050505", "#242424", "#080808", "#141414"]}
          speed={0.18}
          maxPixelCount={250000}
        />
      )}
      <Canvas
        camera={{ position: [0, 0, 5], fov: 42 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: sigma }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[2, 4, 5]} intensity={4} />
        <directionalLight position={[-2, -1, 5]} intensity={3} />
        <pointLight position={[0, 1, 3]} intensity={24} />
        {sigma && (
          <directionalLight
            position={[4, -2, -1]}
            color="#ff352b"
            intensity={2.5}
          />
        )}
        <Object3D sigma={sigma} />
      </Canvas>
    </div>
  );
}
