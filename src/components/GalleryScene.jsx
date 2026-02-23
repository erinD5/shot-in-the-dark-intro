import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import {
  Environment,
  MeshReflectorMaterial,
  OrbitControls,
  Preload,
} from '@react-three/drei'
import { ImageFrame } from './ImageFrame'
import { galleryItems } from '../data/galleryData'

function Frames({ items, activeIndex, onFrameClick }) {
  return (
    <group>
      {items.map((item, i) => (
        <ImageFrame
          key={item.id}
          item={item}
          isActive={i === activeIndex}
          onClick={onFrameClick}
        />
      ))}
    </group>
  )
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]} receiveShadow>
      <planeGeometry args={[20, 20]} />
      <MeshReflectorMaterial
        blur={[300, 100]}
        resolution={1024}
        mixBlur={0.9}
        mixStrength={40}
        roughness={0.8}
        depthScale={1.2}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color="#0a0a0a"
        metalness={0.2}
      />
    </mesh>
  )
}

export function GalleryScene({ activeIndex, onFrameClick }) {
  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 50, position: [0, 1.5, 8] }}
        gl={{ antialias: true, alpha: false }}
      >
        <color attach="background" args={['#0a0a0a']} />
        <fog attach="fog" args={['#0a0a0a', 5, 25]} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
        <directionalLight position={[-5, 5, -5]} intensity={0.3} />
        <Suspense fallback={null}>
          <Environment preset="night" />
          <Frames
            items={galleryItems}
            activeIndex={activeIndex}
            onFrameClick={onFrameClick}
          />
          <Ground />
        </Suspense>
        <OrbitControls
          enablePan={false}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 2.2}
          minDistance={4}
          maxDistance={15}
          enableDamping
          dampingFactor={0.05}
        />
        <Preload all />
      </Canvas>
    </div>
  )
}
