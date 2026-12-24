import { Link } from "react-router-dom";
import "./FilterChips.css";

export default function FilterChips({ newIn, onChange }) {
  return (
    <nav className="home-chips wrap no-scrollbar" aria-label="Browse groceries">
      <button type="button" aria-pressed={newIn} onClick={() => onChange(true)}>New in</button>
      <Link to="/deals">Offers</Link>
      <Link to="/collections/fresh-produce">Fresh</Link>
      <Link to="/collections/special-combos">Combos</Link>
      <button type="button" aria-pressed={!newIn} onClick={() => onChange(false)}>All</button>
    </nav>
  );
}
