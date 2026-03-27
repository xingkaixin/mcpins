import { createRoot } from 'react-dom/client';
import { BookmarkManager } from '../../src/components/BookmarkManager';
import '../../src/styles.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Side panel root container not found.');
}

createRoot(container).render(
  <BookmarkManager className="h-screen min-h-screen" />
);
