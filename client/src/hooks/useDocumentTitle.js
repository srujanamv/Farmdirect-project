import { useEffect } from 'react';

const useDocumentTitle = (title) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title
      ? `${title} | FarmDirect – Indian Agricultural Marketplace`
      : 'FarmDirect – From Farm to Your Table, Directly.';
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
};

export default useDocumentTitle;
