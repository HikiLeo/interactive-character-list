import { lazy, Suspense, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Layers, Heart, ArrowRight, Dices } from 'lucide-react';
import './styles.css';
import './dh/theme.css';
const Editor = lazy(() => import('./main'));
const Sheet = lazy(() => import('./dh/Sheet'));
function Start() {
  const [route, set] = useState(location.hash);
  const [visited, keep] = useState(route === '#psd');
  useEffect(() => {
    function change() {
      set(location.hash);
      if (location.hash === '#psd') keep(true);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  return (
    <Suspense fallback={<main className="dh">Загрузка…</main>}>
      {visited && (
        <div hidden={route !== '#psd'}>
          <Editor />
        </div>
      )}
      {route === '#daggerheart' ? (
        <Sheet />
      ) : (
        route !== '#psd' && (
          <main className="dh landing">
            <div>
              <Dices />
              <h1>Листы персонажей</h1>
              <p>Выберите формат листа</p>
              <div className="choices">
                {[Layers, Heart].map((Icon, i) => (
                  <a key={i} href={i ? '#daggerheart' : '#psd'}>
                    <div className="seal">
                      <Icon />
                    </div>
                    <h2>{i ? 'Daggerheart' : 'Лист из PSD'}</h2>
                    <p>
                      {i
                        ? 'Персонажи, карты и броски'
                        : 'Редактор для PSD, PNG и JPEG'}
                    </p>
                    <strong>
                      Открыть <ArrowRight />
                    </strong>
                  </a>
                ))}
              </div>
              <small>Данные хранятся в браузере на этом устройстве</small>
            </div>
          </main>
        )
      )}
    </Suspense>
  );
}
createRoot(document.getElementById('root')!).render(<Start />);
