"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchEmployees, type EmployeesQuery } from "@/lib/api-client";
import type { EnrichedEmployee } from "@/lib/derived";

export function useEmployeesList(query: EmployeesQuery) {
  const [data, setData] = useState<EnrichedEmployee[]>([]);
  const [total, setTotal] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const key = JSON.stringify(query);

  const recharger = useCallback(() => {
    setChargement(true);
    setErreur(null);
    fetchEmployees(query)
      .then((res) => {
        setData(res.data);
        setTotal(res.total);
      })
      .catch((err) => setErreur(err instanceof Error ? err.message : "Erreur de chargement"))
      .finally(() => setChargement(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    recharger();
  }, [recharger]);

  return { data, total, chargement, erreur, recharger };
}
