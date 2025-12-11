import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Html } from '@react-three/drei';
import { create } from 'zustand';
import * as THREE from 'three';

// ==========================================
// 🌐 LANGUAGE DATA
// ==========================================
const LANG_DATA = {
  en: {
    title: "3D Puzzle Cube",
    shuffle: "Shuffle",
    reset: "Reset",
    progress: "Progress",
    solved: "🎉 Puzzle Solved!",
    instructions: "Click & drag pieces to rotate them",
    pieces: "Pieces"
  },
  mn: {
    title: "3D Эвлүүлдэг Куб",
    shuffle: "Холих",
    reset: "Дахин эхлэх",
    progress: "Ахиц",
    solved: "🎉 Та эвлүүллээ!",
    instructions: "Хэсгүүдийг эргүүлэхийн тулд дарж чирэх",
    pieces: "Хэсгүүд"
  }
};

// ==========================================
// 🗃️ ZUSTAND STORE
// ==========================================
const useGameStore = create((set, get) => ({
  language: 'en',
  pieces: [],
  isSolved: false,
  moves: 0,
  
  setLanguage: (lang) => set({ language: lang }),
  
  initPieces: () => {
    const pieces = Array.from({ length: 8 }, (_, i) => ({
      id: i,
      position: [
        (i % 2) * 1.2 - 0.6,
        Math.floor((i / 2) % 2) * 1.2 - 0.6,
        Math.floor(i / 4) * 1.2 - 0.6
      ],
      rotation: [0, 0, 0],
      targetRotation: [0, 0, 0],
      color: `hsl(${i * 45}, 70%, 60%)`
    }));
    set({ pieces, isSolved: false, moves: 0 });
  },
  
  shufflePieces: () => {
    const { pieces } = get();
    const shuffled = pieces.map(piece => ({
      ...piece,
      rotation: [
        Math.floor(Math.random() * 4) * Math.PI / 2,
        Math.floor(Math.random() * 4) * Math.PI / 2,
        Math.floor(Math.random() * 4) * Math.PI / 2
      ]
    }));
    set({ pieces: shuffled, isSolved: false, moves: 0 });
  },
  
  rotatePiece: (id, axis) => {
    const { pieces } = get();
    const updated = pieces.map(piece => {
      if (piece.id === id) {
        const newRotation = [...piece.rotation];
        newRotation[axis] += Math.PI / 2;
        return { ...piece, rotation: newRotation };
      }
      return piece;
    });
    
    const solved = updated.every(piece => {
      return piece.rotation.every(r => Math.abs(r % (Math.PI * 2)) < 0.1);
    });
    
    set({ pieces: updated, isSolved: solved, moves: get().moves + 1 });
  },
  
  resetPuzzle: () => {
    const { pieces } = get();
    const reset = pieces.map(piece => ({
      ...piece,
      rotation: [0, 0, 0]
    }));
    set({ pieces: reset, isSolved: true, moves: 0 });
  }
}));

// ==========================================
// 🧩 CUBE PIECE COMPONENT
// ==========================================
const CubePiece = ({ piece, index }) => {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const rotatePiece = useGameStore(state => state.rotatePiece);
  
  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.x = THREE.MathUtils.lerp(
        meshRef.current.rotation.x,
        piece.rotation[0],
        0.1
      );
      meshRef.current.rotation.y = THREE.MathUtils.lerp(
        meshRef.current.rotation.y,
        piece.rotation[1],
        0.1
      );
      meshRef.current.rotation.z = THREE.MathUtils.lerp(
        meshRef.current.rotation.z,
        piece.rotation[2],
        0.1
      );
      
      meshRef.current.scale.setScalar(
        THREE.MathUtils.lerp(
          meshRef.current.scale.x,
          hovered ? 1.05 : 1,
          0.1
        )
      );
    }
  });
  
  const handleClick = (e) => {
    e.stopPropagation();
    const axis = Math.floor(Math.random() * 3); // Random axis for demo
    rotatePiece(piece.id, axis);
  };
  
  return (
    <mesh
      ref={meshRef}
      position={piece.position}
      onClick={handleClick}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[0.95, 0.95, 0.95]} />
      <meshStandardMaterial
        color={piece.color}
        roughness={0.3}
        metalness={0.2}
        emissive={hovered ? piece.color : '#000000'}
        emissiveIntensity={hovered ? 0.2 : 0}
      />
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(0.95, 0.95, 0.95)]} />
        <lineBasicMaterial color="#ffffff" opacity={0.3} transparent />
      </lineSegments>
    </mesh>
  );
};

// ==========================================
// 🎬 WIN ANIMATION
// ==========================================
const WinAnimation = () => {
  const isSolved = useGameStore(state => state.isSolved);
  const groupRef = useRef();
  
  useFrame((state) => {
    if (groupRef.current && isSolved) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.5;
    }
  });
  
  if (!isSolved) return null;
  
  return (
    <group ref={groupRef}>
      <pointLight position={[0, 0, 3]} intensity={2} color="#ffff00" />
      <pointLight position={[0, 0, -3]} intensity={2} color="#ff00ff" />
      <pointLight position={[3, 0, 0]} intensity={2} color="#00ffff" />
      <pointLight position={[-3, 0, 0]} intensity={2} color="#ff8800" />
    </group>
  );
};

// ==========================================
// 🎨 3D SCENE
// ==========================================
const Scene = () => {
  const pieces = useGameStore(state => state.pieces);
  
  return (
    <>
      <PerspectiveCamera makeDefault position={[4, 4, 4]} fov={50} />
      <OrbitControls
        enablePan={false}
        minDistance={5}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2}
      />
      
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <directionalLight position={[-10, -10, -5]} intensity={0.3} />
      
      {pieces.map((piece, index) => (
        <CubePiece key={piece.id} piece={piece} index={index} />
      ))}
      
      <WinAnimation />
      
      <Environment preset="city" />
      
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
        <planeGeometry args={[20, 20]} />
        <shadowMaterial opacity={0.3} />
      </mesh>
    </>
  );
};

// ==========================================
// 🎮 UI OVERLAY
// ==========================================
const UI = () => {
  const language = useGameStore(state => state.language);
  const isSolved = useGameStore(state => state.isSolved);
  const moves = useGameStore(state => state.moves);
  const pieces = useGameStore(state => state.pieces);
  const setLanguage = useGameStore(state => state.setLanguage);
  const shufflePieces = useGameStore(state => state.shufflePieces);
  const resetPuzzle = useGameStore(state => state.resetPuzzle);
  
  const t = LANG_DATA[language];
  
  const correctPieces = pieces.filter(piece => 
    piece.rotation.every(r => Math.abs(r % (Math.PI * 2)) < 0.1)
  ).length;
  
  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start pointer-events-auto">
        <div className="bg-black/50 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/10">
          <h1 className="text-3xl font-bold text-white mb-1">{t.title}</h1>
          <p className="text-sm text-gray-300">{t.instructions}</p>
        </div>
        
        {/* Language Switcher */}
        <div className="flex gap-2">
          <button
            onClick={() => setLanguage('en')}
            className={`px-4 py-2 rounded-xl font-semibold transition-all ${
              language === 'en'
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                : 'bg-white/10 text-white/60 hover:bg-white/20'
            }`}
          >
            🇬🇧 EN
          </button>
          <button
            onClick={() => setLanguage('mn')}
            className={`px-4 py-2 rounded-xl font-semibold transition-all ${
              language === 'mn'
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                : 'bg-white/10 text-white/60 hover:bg-white/20'
            }`}
          >
            🇲🇳 MN
          </button>
        </div>
      </div>
      
      {/* Stats */}
      <div className="absolute top-32 left-6 pointer-events-auto">
        <div className="bg-black/50 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/10 space-y-3">
          <div>
            <div className="text-xs text-gray-400 mb-1">{t.progress}</div>
            <div className="text-2xl font-bold text-white">
              {correctPieces}/{pieces.length} {t.pieces}
            </div>
            <div className="mt-2 bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-full transition-all duration-300"
                style={{ width: `${(correctPieces / pieces.length) * 100}%` }}
              />
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-400">Moves</div>
            <div className="text-xl font-bold text-white">{moves}</div>
          </div>
        </div>
      </div>
      
      {/* Controls */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-4 pointer-events-auto">
        <button
          onClick={shufflePieces}
          className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:scale-105 transition-transform"
        >
          🎲 {t.shuffle}
        </button>
        <button
          onClick={resetPuzzle}
          className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:scale-105 transition-transform"
        >
          🔄 {t.reset}
        </button>
      </div>
      
      {/* Win Message */}
      {isSolved && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
          <div className="bg-gradient-to-br from-yellow-400 via-pink-500 to-purple-600 text-white px-12 py-8 rounded-3xl font-bold text-4xl shadow-2xl animate-pulse">
            {t.solved}
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 🚀 MAIN APP
// ==========================================
export default function App() {
  const initPieces = useGameStore(state => state.initPieces);
  const shufflePieces = useGameStore(state => state.shufflePieces);
  
  useEffect(() => {
    initPieces();
    setTimeout(() => shufflePieces(), 500);
  }, []);
  
  return (
    <div className="w-full h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Canvas shadows>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <UI />
    </div>
  );
}