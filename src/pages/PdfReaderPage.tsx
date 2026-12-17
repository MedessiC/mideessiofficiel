import { Navigate, useParams } from 'react-router-dom';
import { ROUTES, getRoute } from '../utils/routes';

export default function PdfReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  if (slug) {
    return <Navigate to={getRoute.libraryDetail(slug)} replace />;
  }
  return <Navigate to={ROUTES.LIBRARY} replace />;
}
