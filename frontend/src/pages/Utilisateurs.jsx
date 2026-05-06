import { useState } from 'react';
import api from '../services/api';
import { useApi } from '../hooks/useApi';
import PasswordInput from '../components/PasswordInput';

export default function Utilisateurs() {
  // Chargement de la liste des utilisateurs (se recharge via reload() après modifications)
  const { data, loading, error, reload } = useApi('/users');

  // Formulaire de création / modification
  const [form, setForm] = useState({
    nom: '', prenom: '', email: '',
    mot_de_passe: '',
    role: 'gestionnaire', // rôle par défaut
  });

  // Si editId est défini, on est en mode "modification" — sinon mode "création"
  const [editId, setEditId]  = useState(null);

  const [msg, setMsg] = useState(''); // message de succès
  const [err, setErr] = useState(''); // message d'erreur

  // Remet le formulaire à son état initial et sort du mode édition
  const reset = () => {
    setForm({ nom: '', prenom: '', email: '', mot_de_passe: '', role: 'gestionnaire' });
    setEditId(null);
  };

  // ── Soumission du formulaire (création ou modification) ───────────────────
  const handleSubmit = async e => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      if (editId) {
        // Mode modification : PUT /api/users/:id
        await api.put(`/users/${editId}`, form);
        setMsg('Utilisateur modifié');
      } else {
        // Mode création : POST /api/users
        await api.post('/users', form);
        setMsg('Utilisateur créé');
      }
      reload(); // recharge la liste
      reset();  // remet le formulaire à vide
    } catch (e) {
      setErr(e.response?.data?.message || 'Erreur');
    }
  };

  // Pré-remplit le formulaire avec les données d'un utilisateur pour l'éditer
  const startEdit = u => {
    setEditId(u.id);
    setForm({
      nom: u.nom, prenom: u.prenom, email: u.email,
      mot_de_passe: '', // vide : ne change le mot de passe que si renseigné
      role: u.role, actif: u.actif,
    });
    setMsg(''); setErr('');
  };

  // Désactivation d'un utilisateur (suppression logique)
  const deactivate = async id => {
    if (!window.confirm('Désactiver cet utilisateur ?')) return;
    try {
      await api.delete(`/users/${id}`);
      reload(); // recharge la liste pour refléter le changement
    } catch (e) {
      setErr(e.response?.data?.message || 'Erreur');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 20 }}>Utilisateurs</h1>

      {msg && <div className="alert alert-success">{msg}</div>}
      {err && <div className="alert alert-error">{err}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* ── Formulaire de création / modification ─────────────────────── */}
        <div className="card">
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>
            {editId ? 'Modifier' : 'Nouvel utilisateur'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Nom *</label>
              <input required value={form.nom}
                onChange={e => setForm(f => ({ ...f, nom: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Prénom *</label>
              <input required value={form.prenom}
                onChange={e => setForm(f => ({ ...f, prenom: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Email *</label>
              <input required type="email" value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>{editId ? 'Nouveau mot de passe (laisser vide = inchangé)' : 'Mot de passe *'}</label>
              <PasswordInput required={!editId} value={form.mot_de_passe}
                onChange={e => setForm(f => ({ ...f, mot_de_passe: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Rôle</label>
              <select value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="gestionnaire">Gestionnaire</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">
                {editId ? 'Enregistrer' : 'Créer'}
              </button>
              {/* Bouton Annuler visible uniquement en mode modification */}
              {editId && (
                <button type="button" className="btn btn-secondary" onClick={reset}>
                  Annuler
                </button>
              )}
            </div>
          </form>
        </div>

        {/* ── Liste des utilisateurs ────────────────────────────────────── */}
        <div className="card">
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 14 }}>Liste</h2>
          {loading && <p>Chargement…</p>}
          {error   && <div className="alert alert-error">{error}</div>}
          <div className="table-wrapper">
            <table>
              <thead>
                <tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Actif</th><th></th></tr>
              </thead>
              <tbody>
                {data?.map(u => (
                  <tr key={u.id}>
                    <td>{u.prenom} {u.nom}</td>
                    <td style={{ fontSize: 12 }}>{u.email}</td>
                    <td>
                      {/* Badge orange pour admin, vert pour gestionnaire */}
                      <span className={`badge ${u.role === 'admin' ? 'badge-alerte' : 'badge-disponible'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>{u.actif ? '✓' : '✗'}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" style={{ margin: 4 ,width:100 ,height :35, textAlign:'center' }} onClick={() => startEdit(u)}>
                        Éditer
                      </button>
                      {/* Bouton désactiver visible uniquement si l'utilisateur est actif */}
                      {u.actif === 1 && (
                        <button className="btn btn-danger btn-sm" style={{ margin: 4 ,width:100 ,height :35, }}
                          onClick={() => deactivate(u.id)}>
                          Suprimier
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
