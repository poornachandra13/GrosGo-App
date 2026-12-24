import { Link, useLocation } from "react-router-dom";
import { productPath } from "../../utils/helpers.js";

export default function ProductLink({ slug, ...props }) {
  const { pathname, search } = useLocation();
  // The desktop phone frame opens detail pages in the full browser viewport.
  const target = window.self !== window.top ? "_top" : undefined;
  return <Link {...props} to={productPath(slug)} state={{ from: pathname + search }} target={target} />;
}
