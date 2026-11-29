import { useEffect, useState } from "react";
import apiFetch from "../../api";
import Button from "../../components/Button";
import DataTable from "../../components/DataTable";
import Pagination from "../../components/Pagination";
import ConfirmModal from "../../components/ConfirmModal";

const ITEMS_PER_PAGE = 10;

// user = l'admin connecte (passe par App : <View user={user} />)
export default function AdminUsers({ user }) {
    const [users, setUsers] = useState();
    const [page, setPage] = useState(1);
    const [confirm, setConfirm] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        apiFetch(`/users?page=${page}&itemsPerPage=${ITEMS_PER_PAGE}&sort=email`)
            .then(response => response.json())
            .then(data => setUsers(data));
    }, [page]);

    function changeRole(target) {
        const role = target.role === "admin" ? "user" : "admin";
        apiFetch("/users/" + target.id, {
            method: "PATCH",
            body: JSON.stringify({ role })
        })
            .then(response => {
                if (!response.ok) throw new Error("Modification impossible");
                return response.json();
            })
            .then(data => setUsers((oldUsers) =>
                oldUsers.map(item => item.id === data.id ? data : item)
            ))
            .catch(error => setError(error.message))
            .finally(() => setConfirm(null));
    }

    function handleDelete(target) {
        apiFetch("/users/" + target.id, { method: "DELETE" })
            .then(response => {
                if (!response.ok) throw new Error("Suppression impossible");
                setUsers((oldUsers) => oldUsers.filter(item => item.id !== target.id));
            })
            .catch(error => setError(error.message))
            .finally(() => setConfirm(null));
    }

    return <>
        <h2>Utilisateurs</h2>
        {error && <p className="error">{error}</p>}

        <DataTable
            columns={[
                { key: "email", label: "Email" },
                { key: "firstname", label: "Prénom" },
                { key: "lastname", label: "Nom" },
                { key: "role", label: "Rôle" }
            ]}
            rows={users}
            // Pas d'action sur son propre compte (un admin ne peut ni se retirer ses droit, ni se supprimer)
            actions={(row) => row.id !== user.id && <>
                <Button
                    content={row.role === "admin" ? "Passer user" : "Passer admin"}
                    onClick={() => setConfirm({
                        message: `Changer le rôle de ${row.email} ?`,
                        onConfirm: () => changeRole(row)
                    })}
                />
                <Button content="Supprimer" className="danger" onClick={() => setConfirm({
                    message: `Supprimer ${row.email} ? Ses réservations seront aussi supprimées.`,
                    onConfirm: () => handleDelete(row)
                })} />
            </>}
            emptyMessage="Aucun utilisateur"
        />
        <Pagination page={page} hasNext={users?.length === ITEMS_PER_PAGE} onPageChange={setPage} />

        <ConfirmModal
            message={confirm?.message}
            onConfirm={confirm?.onConfirm}
            onCancel={() => setConfirm(null)}
        />
    </>
}
