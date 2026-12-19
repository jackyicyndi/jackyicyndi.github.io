import { MONSTER_COMPONENTS } from './Monsters';

export default function TreeLoading() {
  return (
    <div className="tree-loading" role="status" aria-live="polite">
      <div className="tree-loading-text">CYNDI正在录音</div>
      <div className="tree-loading-monsters" aria-hidden="true">
        {MONSTER_COMPONENTS.map((Monster, index) => (
          <span
            className="tree-loading-monster"
            key={index}
            style={{ animationDelay: `${index * 0.16}s` }}
          >
            <Monster />
          </span>
        ))}
      </div>
    </div>
  );
}
