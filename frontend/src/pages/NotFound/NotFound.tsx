import { Link } from 'react-router-dom';
import { Button } from '@components/common';
import { Home, ArrowLeft } from 'lucide-react';

/**
 * 404 Not Found page component
 */
export const NotFound = () => {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="mb-2 text-9xl font-bold text-secondary-200">404</h1>
      <h2 className="mb-4 text-2xl font-bold text-secondary-900">Page Not Found</h2>
      <p className="mb-8 max-w-md text-secondary-600">
        The page you're looking for doesn't exist or has been moved. Please check the URL or
        navigate back to the home page.
      </p>
      <div className="flex gap-4">
        <Link to="/">
          <Button leftIcon={<Home className="h-4 w-4" />}>Go Home</Button>
        </Link>
        <Button
          variant="outline"
          onClick={() => window.history.back()}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Go Back
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
