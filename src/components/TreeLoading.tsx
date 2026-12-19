import { MONSTER_URLS } from './monsterAssets';

export default function TreeLoading() {
  return (
    <div className="tree-loading" role="status" aria-live="polite">
      <div className="tree-loading-text">CYNDI正在录音</div>
      <div className="tree-loading-monsters" aria-hidden="true">
        {MONSTER_URLS.map((url, index) => (
          <span
            className="tree-loading-monster"
            key={url}
            style={{ animationDelay: `${index * 0.16}s` }}
          >
            <img src={url} alt="" />
          </span>
        ))}
      </div>
    </div>
  );
}
