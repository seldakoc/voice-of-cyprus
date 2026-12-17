import { useApp } from './lib/store.jsx';
import { Layout } from './components/Layout.jsx';
import { Toasts, ConfirmDialog } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Explore from './pages/Explore.jsx';
import ProposalDetail from './pages/ProposalDetail.jsx';
import Submit from './pages/Submit.jsx';
import Polls from './pages/Polls.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Insights from './pages/Insights.jsx';
import Activity from './pages/Activity.jsx';
import Admin from './pages/Admin.jsx';
import MapPage from './pages/Map.jsx';
import Institution from './pages/Institution.jsx';

const PAGES = {
  home: Home,
  explore: Explore,
  proposal: ProposalDetail,
  submit: Submit,
  polls: Polls,
  dashboard: Dashboard,
  insights: Insights,
  activity: Activity,
  admin: Admin,
  map: MapPage,
  institution: Institution,
};

export default function App() {
  const { route } = useApp();
  const Page = PAGES[route.page] || Home;
  return (
    <Layout>
      <div className="page-enter" key={route.page + (route.param || '')}>
        <Page param={route.param} />
      </div>
      <Toasts />
      <ConfirmDialog />
    </Layout>
  );
}
