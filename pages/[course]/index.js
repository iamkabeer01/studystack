// Additional courses share the dashboard and navigation.
import Bank from '../../components/Bank';
import {catalog} from '../../catalog.mjs';

export function getStaticPaths() {
  return {paths:catalog.map(c=>({params:{course:c.slug}})),fallback:false};
}
export function getStaticProps({params}) {
  return {props:{course:catalog.find(c=>c.slug===params.course)}};
}
export default Bank;
