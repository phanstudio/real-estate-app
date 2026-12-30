import { useNavigate } from "react-router-dom";
export function HeroSearchBar() {
  const navigate = useNavigate();
  return (
    <form
      className="grid w-full max-w-3xl gap-3 rounded-2xl bg-white p-4 shadow-xl sm:grid-cols-[1fr_2fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const p = new URLSearchParams();
        if (d.get("listing_type"))
          p.set("listing_type", String(d.get("listing_type")));
        if (d.get("city")) p.set("city", String(d.get("city")));
        navigate(`/properties?${p}`);
      }}
    >
      <label className="text-xs font-semibold">
        I want to
        <select
          name="listing_type"
          className="mt-1 block w-full rounded-lg border border-line bg-white p-2 text-sm"
        >
          <option value="rent">Rent</option>
          <option value="buy">Buy</option>
        </select>
      </label>
      <label className="text-xs font-semibold">
        City
        <input
          name="city"
          className="mt-1 block w-full rounded-lg border border-line p-2 text-sm"
          placeholder="Where would you like to live?"
        />
      </label>
      <button className="self-end rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white">
        Search homes
      </button>
    </form>
  );
}
