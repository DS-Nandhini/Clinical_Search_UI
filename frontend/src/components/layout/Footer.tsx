import { Heart } from 'lucide-react';

/**
 * Application Footer component
 */
export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-secondary-200 bg-white">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* Copyright */}
          <p className="text-sm text-secondary-500">
            © {currentYear} {import.meta.env.VITE_APP_NAME || 'Lab Search'}. All rights reserved.
          </p>

          {/* Built with */}
          <p className="flex items-center gap-1 text-sm text-secondary-500">
            Built with <Heart className="h-4 w-4 fill-red-500 text-red-500" /> using React + Vite
          </p>

          {/* Links */}
          <div className="flex items-center gap-4">
            <a
              href="#"
              className="text-sm text-secondary-500 transition-colors hover:text-primary-600"
            >
              Privacy Policy
            </a>
            <a
              href="#"
              className="text-sm text-secondary-500 transition-colors hover:text-primary-600"
            >
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
