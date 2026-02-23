import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { useRef } from 'react'
import * as THREE from 'three'

export function ImageFrame({ item, isActive, onClick }) {
  const groupRef = useRef()
  const texture = useTexture(item.url)

  useFrame((state) => {
    if (!groupRef.current) return
    // Subtle idle animation - gentle float
    groupRef.current.position.y = item.position[1] + Math.sin(state.clock.elapsedTime * 0.5) * 0.02
    // Slight scale pulse when active
    const scale = isActive ? 1.02 : 1
    groupRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.05)
  })

  const width = 1.5 * item.ratio
  const height = 1.5

  return (
    <group
      ref={groupRef}
      position={item.position}
      rotation={item.rotation}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(item)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={texture}
          toneMapped={false}
          envMapIntensity={0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
