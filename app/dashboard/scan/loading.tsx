import Spinner from '@/components/ui/Spinner';

export default function ScanLoading() {
  return (
    <div className="flex items-center justify-center py-20">
      <Spinner size="lg" />
    </div>
  );
}
