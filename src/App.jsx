import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/public/accueil/Home";
import Layout from "./components/layout/Layout";
import FormationDetail from "./pages/public/accueil/formations/FormationDetail";
import ActualiteDetail from "./pages/public/accueil/actualites/ActualiteDetail";
import APropos from "./pages/public/accueil/APropos/Apropos";
import Login from "./pages/public/Login";
import Inscription from "./pages/public/Inscription";
import LearningCourse from "./pages/public/accueil/formations/LearningCourse";
import Formations from "./pages/public/accueil/formations/Formations";
import ApprenantDashboard from "./pages/apprenants/ApprenantDashboard";
import MesFormations from "./pages/apprenants/MesFormations";
import Certificats from "./pages/apprenants/Certificats";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminPaiements from "./pages/admin/AdminPaiements";
import AdminUtilisateurs from "./pages/admin/AdminUtilisateurs";
import AdminProfesseurs from "./pages/admin/AdminProfesseurs";
import ChangerMotDePasse from "./pages/public/ChangerMotDePasse";
import AdminFormations from "./pages/admin/AdminFormations";
import AdminFormationEditor from "./pages/admin/AdminFormationEditor";
import ProfesseurFormations from "./pages/professeur/ProfesseurFormations";
import ProfesseurFormation from "./pages/professeur/ProfesseurFormation";
import MesDocuments from "./pages/apprenants/MesDocuments";
import ProtectedRoute from "./components/auth/ProtectedRoute";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/formations" element={<Formations />} />
          <Route path="/formations/:id" element={<FormationDetail />} />
          <Route
            path="/apprenant/formations"
            element={
              <ProtectedRoute>
                <MesFormations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/apprenant/certificats"
            element={
              <ProtectedRoute>
                <Certificats />
              </ProtectedRoute>
            }
          />
          <Route
            path="/learn/:id"
            element={
              <ProtectedRoute>
                <LearningCourse />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/paiements"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminPaiements />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/utilisateurs"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminUtilisateurs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/formations"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminFormations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/formations/nouvelle"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminFormationEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/formations/:id"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminFormationEditor />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/professeurs"
            element={
              <ProtectedRoute roles={["ROLE_ADMIN"]}>
                <AdminProfesseurs />
              </ProtectedRoute>
            }
          />
          <Route path="/changer-mot-de-passe" element={<ChangerMotDePasse />} />
          <Route
            path="/professeur"
            element={
              <ProtectedRoute roles={["ROLE_PROFESSEUR", "ROLE_ADMIN"]}>
                <ProfesseurFormations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/professeur/formations/:id"
            element={
              <ProtectedRoute roles={["ROLE_PROFESSEUR", "ROLE_ADMIN"]}>
                <ProfesseurFormation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/apprenant/documents"
            element={
              <ProtectedRoute>
                <MesDocuments />
              </ProtectedRoute>
            }
          />
          <Route path="/a-propos" element={<APropos />} />
          <Route path="/actualites/:id" element={<ActualiteDetail />} />
          <Route path="/inscription" element={<Inscription />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/apprenant"
            element={
              <ProtectedRoute>
                <ApprenantDashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}