import { useRoute } from '@/lib/router'
import { StoreProvider } from '@/lib/store'
import Landing from '@/landing/Landing'
import CategoryPage from '@/landing/CategoryPage'
import EmployeePortal from '@/employee/EmployeePortal'
import AdminPortal from '@/admin/AdminPortal'

export default function App() {
  const { segments } = useRoute()
  const [root, ...rest] = segments
  return (
    <StoreProvider>
      {root === 'employee' ? (
        <EmployeePortal segments={rest} />
      ) : root === 'admin' ? (
        <AdminPortal segments={rest} />
      ) : root === 'products' && rest[0] ? (
        <CategoryPage id={rest[0]} />
      ) : (
        <Landing />
      )}
    </StoreProvider>
  )
}
