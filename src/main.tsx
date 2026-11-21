import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initLanguage } from './i18n';

// Direction/language first, so the first paint is already in the chosen language
initLanguage();

createRoot(document.getElementById('root')!).render(<App />);
