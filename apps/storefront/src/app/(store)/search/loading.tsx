import { StoreSkeleton } from '@/components/states';

/**
 * Shown while search results load. Kept to routes that never 404: a loading boundary above a
 * page that calls notFound() makes Next stream a 200 before the 404 is known (a soft 404).
 */
export default function Loading() {
  return <StoreSkeleton />;
}
