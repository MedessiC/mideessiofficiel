import { Loader2 } from 'lucide-react';
import PageLoader from './PageLoader';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  fullScreen?: boolean;
}

const LoadingSpinner = ({ size = 'md', fullScreen = false }: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  const spinner = (
    <Loader2 className={`${sizeClasses[size]} animate-spin text-gold`} />
  );

  if (fullScreen) {
    return <PageLoader />;
  }

  return spinner;
};

export default LoadingSpinner;
