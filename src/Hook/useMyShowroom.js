import { useEffect, useState } from "react";
import baseUrl from "../Components/services/baseUrl";

/** The logged-in manager's showroom, team and this month's performance (null until loaded). */
export default function useMyShowroom() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(`${baseUrl}/api/showrooms/mine`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive) setData(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return data;
}
