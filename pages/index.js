// Open the course library. Existing lesson URLs still resolve directly.
import Library from '../components/Library';
import {directory} from '../catalog.mjs';

export function getStaticProps() {
  return {props:{courses:directory}};
}
export default Library;
