import { useEffect, useState } from "react";
import apiFetch from "../api";
import Button from "../components/Button";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import ReservationForm from "./ReservationForm";
import { EQUIPMENT_STATUS } from "../labels";

const ITEMS_PER_PAGE = 5;

export default function Catalogue() {
    const [equipments, setEquipments] = useState();
    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState("");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [message, setMessage] = useState("");

    // Les catégories pour le filtre : chargée une seule fois
    useEffect(() => {
        apiFetch("/categories?sort=name")
            .then(response => response.json())
            .then(data => setCategories(data));
    }, []);

    // Les équipements : rechargés quand la page ou le filtre change
    useEffect(() => {
        const params = new URLSearchParams({ page, itemsPerPage: ITEMS_PER_PAGE, sort: "name" });
        if (categoryId) params.set("categoryId", categoryId);

        apiFetch("/equipments?" + params)
            .then(response => response.json())
            .then(data => setEquipments(data));
    }, [page, categoryId]);

    function handleFilter(event) {
        setCategoryId(event.currentTarget.value);
        setPage(1); // nouveau filtre => on revient a la page 1
    }

    function handleReserved() {
        setMessage(`Demande envoyée pour "${selected.name}". Suivez-la dans "Mes réservations".`);
        setSelected(null);
    }

    return <>
        <h2>Catalogue</h2>

        <select value={categoryId} onChange={handleFilter}>
            <option value="">Toutes les catégories</option>
            {categories.map(category =>
                <option key={category.id} value={category.id}>{category.name}</option>
            )}
        </select>

        {message && <p>{message}</p>}

        <DataTable
            columns={[
                { key: "name", label: "Nom" },
                { key: "Category", label: "Catégorie", render: (row) => row.Category?.name },
                { key: "description", label: "Description" },
                { key: "status", label: "État", render: (row) => EQUIPMENT_STATUS[row.status] }
            ]}
            rows={equipments}
            actions={(row) => row.status === "available" &&
                <Button content="Réserver" onClick={() => { setSelected(row); setMessage(""); }} />
            }
            emptyMessage="Aucun équipement"
        />
        <Pagination page={page} hasNext={equipments?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        {selected && <ReservationForm
            key={selected.id}
            equipment={selected}
            onDone={handleReserved}
            onCancel={() => setSelected(null)}
        />}
    </>
}
