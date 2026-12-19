import { useId, type ReactNode } from 'react';

type MonsterProps = {
  className?: string;
};

function StickerSvg({ children, className }: { children: ReactNode; className?: string }) {
  const rawId = useId().replace(/:/g, '');
  const filterId = `monster-sticker-${rawId}`;

  return (
    <svg
      className={`monster-svg${className ? ` ${className}` : ''}`}
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={filterId} x="-30%" y="-30%" width="160%" height="160%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="4.5" result="expanded" />
          <feFlood floodColor="#ffffff" result="white" />
          <feComposite in="white" in2="expanded" operator="in" result="outline" />
          <feGaussianBlur in="expanded" stdDeviation="1.3" result="blur" />
          <feOffset in="blur" dx="0" dy="2.6" result="shadowOffset" />
          <feFlood floodColor="#050912" floodOpacity="0.42" result="shadowColor" />
          <feComposite in="shadowColor" in2="shadowOffset" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="outline" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g
        filter={`url(#${filterId})`}
        stroke="#8e97a4"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {children}
      </g>
    </svg>
  );
}

export function MonsterCrown({ className }: MonsterProps) {
  return (
    <StickerSvg className={className}>
      <path d="M37 78 C30 82 31 91 37 96 C44 101 52 97 54 88 L53 79 Z" fill="#61C4B2" />
      <path d="M68 78 C65 87 67 95 74 99 C82 102 89 96 88 88 C87 82 83 78 79 76 Z" fill="#61C4B2" />
      <path
        d="M30 79 C25 63 28 52 33 43 L39 30 C41 24 46 26 49 32 L54 45 L59 21 C61 13 66 13 67 21 L71 46 L77 33 C80 27 85 29 86 36 L88 54 C92 68 87 78 78 82 C64 88 41 87 30 79 Z"
        fill="#F5E27A"
      />
      <circle cx="40" cy="29" r="6" fill="#F5E27A" />
      <circle cx="61" cy="16" r="6" fill="#F5E27A" />
      <circle cx="79" cy="31" r="6" fill="#F5E27A" />
      <circle cx="52" cy="59" r="3.2" fill="#59626e" stroke="none" />
      <circle cx="67" cy="59" r="3.2" fill="#59626e" stroke="none" />
      <circle cx="51" cy="58" r="1" fill="#fff" stroke="none" />
      <circle cx="66" cy="58" r="1" fill="#fff" stroke="none" />
      <path d="M54 69 Q60 74 66 69" fill="none" stroke="#59626e" strokeWidth="2.2" />
      <circle cx="43" cy="66" r="2.8" fill="#F4A7A0" stroke="none" opacity="0.85" />
      <circle cx="77" cy="66" r="2.8" fill="#F4A7A0" stroke="none" opacity="0.85" />
    </StickerSvg>
  );
}

export function MonsterPlanet({ className }: MonsterProps) {
  return (
    <StickerSvg className={className}>
      <ellipse cx="60" cy="64" rx="54" ry="15" fill="none" stroke="#8e97a4" strokeWidth="10" />
      <ellipse cx="60" cy="64" rx="54" ry="15" fill="none" stroke="#F5E27A" strokeWidth="5.6" />
      <path d="M57 82 C52 91 52 97 58 99 C64 101 69 95 67 84 Z" fill="#F2A15D" />
      <path
        d="M58 21 C61 17 65 16 69 20 L95 55 C99 60 98 65 93 68 L67 86 C62 89 58 89 53 86 L27 68 C22 65 21 60 25 55 Z"
        fill="#F18A80"
      />
      <path
        d="M6 64 C6 72.3 30.2 79 60 79 C89.8 79 114 72.3 114 64"
        fill="none"
        stroke="#8e97a4"
        strokeWidth="10"
      />
      <path
        d="M6 64 C6 72.3 30.2 79 60 79 C89.8 79 114 72.3 114 64"
        fill="none"
        stroke="#F5E27A"
        strokeWidth="5.6"
      />
      <circle cx="51" cy="58" r="3.4" fill="#59626e" stroke="none" />
      <circle cx="68" cy="58" r="3.4" fill="#59626e" stroke="none" />
      <circle cx="49.8" cy="56.8" r="1.1" fill="#fff" stroke="none" />
      <circle cx="66.8" cy="56.8" r="1.1" fill="#fff" stroke="none" />
      <path d="M55 68 Q60 73 65 68" fill="none" stroke="#59626e" strokeWidth="2.4" />
      <path d="M58 70.5 L62 70.5 L61 74 L59 74 Z" fill="#fff" stroke="#7f8792" strokeWidth="1.2" />
    </StickerSvg>
  );
}

export function MonsterWhale({ className }: MonsterProps) {
  return (
    <StickerSvg className={className}>
      <path
        d="M78 52 C88 42 101 37 114 42 C107 48 101 58 98 72 C93 63 86 58 77 59 Z"
        fill="#2E8FEA"
      />
      <path d="M84 66 C94 70 103 79 106 90 C97 86 87 84 78 84 Z" fill="#2E8FEA" />
      <path
        d="M45 77 C50 88 60 94 69 91 C64 84 61 79 61 74 Z"
        fill="#2E8FEA"
      />
      <path
        d="M16 62 C20 45 38 36 57 36 C75 36 88 46 90 59 C92 71 82 80 65 82 C46 84 26 79 18 71 C14 67 14 65 16 62 Z"
        fill="#2E8FEA"
      />
      <path
        d="M24 55 L33 46 L39 55 L49 46 L56 53 L50 60 L41 61 L34 68 L28 62 Z"
        fill="#F4F8FF"
      />
      <path
        d="M64 37 C58 29 62 21 69 18"
        fill="none"
        stroke="#8e97a4"
        strokeWidth="8"
      />
      <path d="M64 37 C58 29 62 21 69 18" fill="none" stroke="#2E8FEA" strokeWidth="4.5" />
      <circle cx="72" cy="16" r="5.5" fill="#7CC95B" />
      <circle cx="70.5" cy="14.5" r="1.4" fill="#fff" stroke="none" opacity="0.7" />
      <circle cx="65" cy="47" r="4" fill="#59626e" stroke="none" />
      <circle cx="63.5" cy="45.5" r="1.2" fill="#fff" stroke="none" />
      <path d="M94 49 L100 46 M97 55 L104 52 M98 62 L105 59" stroke="#8e97a4" strokeWidth="2" fill="none" />
    </StickerSvg>
  );
}

export function MonsterCandy({ className }: MonsterProps) {
  return (
    <StickerSvg className={className}>
      <ellipse cx="53" cy="27" rx="17" ry="5" fill="none" stroke="#8e97a4" strokeWidth="7" />
      <ellipse cx="53" cy="27" rx="17" ry="5" fill="none" stroke="#F5E27A" strokeWidth="3.4" />
      <path d="M44 86 C39 92 41 102 48 105 C56 107 62 101 61 91 L58 84 Z" fill="#2E8FEA" />
      <path d="M67 86 C66 96 72 104 80 103 C87 102 90 94 85 88 Z" fill="#2E8FEA" />
      <path
        d="M34 58 L12 49 C8 47 6 51 8 55 L20 67 C25 73 31 73 36 70 Z"
        fill="#F08FE0"
      />
      <path
        d="M84 55 L106 47 C111 45 112 50 109 54 L97 67 C92 73 86 73 82 69 Z"
        fill="#F08FE0"
      />
      <path
        d="M30 58 C34 41 50 33 66 35 C82 37 93 50 92 64 C91 79 78 89 62 89 C44 89 30 78 27 67 C26 51 27 55 30 58 Z"
        fill="#F08FE0"
      />
      <path
        d="M87 43 L89.3 48 L94.5 48.8 L90.6 52.5 L91.5 57.6 L87 55.2 L82.4 57.6 L83.3 52.5 L79.5 48.8 L84.7 48 Z"
        fill="#F5E27A"
      />
      <path d="M93 52 L94.3 55 L97.3 55.4 L95 57.6 L95.7 60.5 L93 59.1 L90.3 60.5 L91 57.6 L88.7 55.4 L91.7 55 Z" fill="#F5E27A" />
      <path d="M84 60 L84.8 61.8 L86.8 62.1 L85.3 63.5 L85.7 65.4 L84 64.5 L82.3 65.4 L82.7 63.5 L81.2 62.1 L83.2 61.8 Z" fill="#F5E27A" />
      <circle cx="52" cy="58" r="3.3" fill="#59626e" stroke="none" />
      <circle cx="68" cy="58" r="3.3" fill="#59626e" stroke="none" />
      <circle cx="50.8" cy="56.8" r="1.05" fill="#fff" stroke="none" />
      <circle cx="66.8" cy="56.8" r="1.05" fill="#fff" stroke="none" />
      <path d="M54 68 Q60 73 66 68" fill="none" stroke="#59626e" strokeWidth="2.3" />
      <circle cx="43" cy="65" r="2.8" fill="#F7B5EE" stroke="none" />
      <circle cx="77" cy="65" r="2.8" fill="#F7B5EE" stroke="none" />
    </StickerSvg>
  );
}

export function MonsterHeart({ className }: MonsterProps) {
  return (
    <StickerSvg className={className}>
      <path
        d="M46 44 C39 37 34 28 31 18"
        fill="none"
        stroke="#8e97a4"
        strokeWidth="13"
      />
      <path d="M46 44 C39 37 34 28 31 18" fill="none" stroke="#3C9DEA" strokeWidth="8.5" />
      <path
        d="M77 43 C84 36 88 27 91 17"
        fill="none"
        stroke="#8e97a4"
        strokeWidth="13"
      />
      <path d="M77 43 C84 36 88 27 91 17" fill="none" stroke="#3C9DEA" strokeWidth="8.5" />
      <circle cx="25" cy="13" r="3.6" fill="#3C9DEA" />
      <circle cx="31" cy="8.5" r="3.6" fill="#3C9DEA" />
      <circle cx="37" cy="11" r="3.4" fill="#3C9DEA" />
      <circle cx="86" cy="10" r="3.4" fill="#3C9DEA" />
      <circle cx="92" cy="7.5" r="3.6" fill="#3C9DEA" />
      <circle cx="97" cy="13" r="3.6" fill="#3C9DEA" />
      <path d="M48 84 C44 92 47 101 54 103 C61 104 65 99 64 93 L61 83 Z" fill="#3C9DEA" />
      <path d="M70 84 C68 94 72 103 80 102 C88 101 91 92 86 85 Z" fill="#3C9DEA" />
      <path
        d="M60 87 C44 79 33 68 33 54 C33 40 46 33 58 42 C61 44 62 48 62 48 C62 48 64 44 68 41 C80 33 93 38 93 53 C93 68 80 81 60 87 Z"
        fill="#3C9DEA"
      />
      <circle cx="52" cy="57" r="3.4" fill="#59626e" stroke="none" />
      <circle cx="68" cy="57" r="3.4" fill="#59626e" stroke="none" />
      <circle cx="50.8" cy="55.8" r="1.1" fill="#fff" stroke="none" />
      <circle cx="66.8" cy="55.8" r="1.1" fill="#fff" stroke="none" />
      <path d="M54 67 Q60 72 66 67" fill="none" stroke="#59626e" strokeWidth="2.3" />
    </StickerSvg>
  );
}

export const MONSTER_COMPONENTS = [
  MonsterCrown,
  MonsterPlanet,
  MonsterWhale,
  MonsterCandy,
  MonsterHeart,
];
