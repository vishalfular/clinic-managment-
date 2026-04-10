import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import PageShell from '../../../components/ui/PageShell'
import { 
  DollarSign, 
  FileText, 
  CreditCard, 
  Banknote, 
  Globe, 
  TrendingUp, 
  Calendar,
  Plus,
  Eye,
  Download
} from 'lucide-react'

export default function BillingDashboard() {
  const [stats, setStats] = useState({
    totalInvoices: 0,
    pendingPayments: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    cashPayments: 0,
    cardPayments: 0,
    onlinePayments: 0
  })
  const [recentInvoices, setRecentInvoices] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        // Fetch invoices
        const invoicesRef = collection(db, 'invoices')
        const invoicesQuery = query(invoicesRef, orderBy('createdAt', 'desc'))
        
        const unsubscribe = onSnapshot(invoicesQuery, (snapshot) => {
          const invoicesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          
          // Calculate statistics
          const totalInvoices = invoicesData.length
          const pendingPayments = invoicesData.filter(inv => inv.status === 'pending').length
          const totalRevenue = invoicesData.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0)
          
          // Today's revenue
          const today = new Date().toISOString().split('T')[0]
          const todayRevenue = invoicesData
            .filter(inv => inv.createdAt?.toDate?.()?.toISOString?.()?.split('T')[0] === today)
            .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0)
          
          // Payment method breakdown
          const cashPayments = invoicesData
            .filter(inv => inv.paymentMethod === 'cash' && inv.status === 'paid')
            .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0)
          
          const cardPayments = invoicesData
            .filter(inv => inv.paymentMethod === 'card' && inv.status === 'paid')
            .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0)
          
          const onlinePayments = invoicesData
            .filter(inv => inv.paymentMethod === 'online' && inv.status === 'paid')
            .reduce((sum, inv) => sum + (inv.totalAmount || 0), 0)
          
          setStats({
            totalInvoices,
            pendingPayments,
            totalRevenue,
            todayRevenue,
            cashPayments,
            cardPayments,
            onlinePayments
          })
          
          setRecentInvoices(invoicesData.slice(0, 5))
          setLoading(false)
        })
        
        return unsubscribe
      } catch (error) {
        console.error('Error fetching billing data:', error)
        setLoading(false)
      }
    }
    
    fetchBillingData()
  }, [])

  if (loading) {
    return (
      <div className="app-bg flex items-center justify-center p-6">
        <div className="card p-10 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-800 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading billing data…</p>
        </div>
      </div>
    )
  }

  return (
    <PageShell
      title="Billing & Payments"
      subtitle="Manage invoices, payments, and billing"
      icon={<DollarSign className="w-6 h-6 text-slate-800" />}
      actions={
        <div className="flex gap-2">
          <Link to="/receptionist/billing/create" className="btn btn-primary">
            <Plus className="w-4 h-4" />
            <span>Create invoice</span>
          </Link>
          <Link to="/receptionist/billing/reports" className="btn btn-secondary">
            <Download className="w-4 h-4" />
            <span>Reports</span>
          </Link>
          <Link to="/receptionist" className="btn btn-secondary">
            Back
          </Link>
        </div>
      }
    >
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <FileText className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Total Invoices</h3>
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats.totalInvoices}</p>
            <p className="text-sm text-slate-600 mt-2">All time</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <DollarSign className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Pending Payments</h3>
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats.pendingPayments}</p>
            <p className="text-sm text-slate-600 mt-2">Awaiting payment</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <TrendingUp className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Total Revenue</h3>
            </div>
            <p className="text-3xl font-bold text-slate-900">₹{stats.totalRevenue.toLocaleString()}</p>
            <p className="text-sm text-slate-600 mt-2">All time</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Calendar className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Today's Revenue</h3>
            </div>
            <p className="text-3xl font-bold text-slate-900">₹{stats.todayRevenue.toLocaleString()}</p>
            <p className="text-sm text-slate-600 mt-2">Today</p>
          </div>
        </div>

        {/* Payment Methods Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Banknote className="w-6 h-6 text-slate-700" />
               <h3 className="text-lg font-semibold">Cash Payments</h3>
            </div>
            <p className="text-2xl font-bold text-slate-900">₹{stats.cashPayments.toLocaleString()}</p>
            <p className="text-sm text-slate-600 mt-2">Total cash received</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <CreditCard className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Card Payments</h3>
            </div>
            <p className="text-2xl font-bold text-slate-900">₹{stats.cardPayments.toLocaleString()}</p>
            <p className="text-sm text-slate-600 mt-2">Total card payments</p>
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Globe className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Online Payments</h3>
            </div>
            <p className="text-2xl font-bold text-slate-900">₹{stats.onlinePayments.toLocaleString()}</p>
            <p className="text-sm text-slate-600 mt-2">Total online payments</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="section-title mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/receptionist/billing/create"
              className="card card-hover rounded-xl p-4"
            >
              <div className="flex items-center space-x-3">
                <Plus className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Create Invoice</h3>
                  <p className="text-sm text-slate-600">Generate new invoice</p>
                </div>
              </div>
            </Link>

            <Link
              to="/receptionist/billing/invoices"
              className="card card-hover rounded-xl p-4"
            >
              <div className="flex items-center space-x-3">
                <FileText className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">View Invoices</h3>
                  <p className="text-sm text-slate-600">Manage all invoices</p>
                </div>
              </div>
            </Link>

            <Link
              to="/receptionist/billing/payments"
              className="card card-hover rounded-xl p-4"
            >
              <div className="flex items-center space-x-3">
                <CreditCard className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Process Payments</h3>
                  <p className="text-sm text-slate-600">Handle payments</p>
                </div>
              </div>
            </Link>

            <Link
              to="/receptionist/billing/reports"
              className="card card-hover rounded-xl p-4"
            >
              <div className="flex items-center space-x-3">
                <Download className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Download Reports</h3>
                  <p className="text-sm text-slate-600">Generate reports</p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="card p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Recent Invoices</h2>
            <Link
              to="/receptionist/billing/invoices"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800"
            >
              View All →
            </Link>
          </div>
          
          {recentInvoices.length === 0 ? (
            <p className="text-slate-600 text-center py-8">No invoices found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInvoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td>
                        <span className="font-mono text-blue-700">#{invoice.invoiceNumber}</span>
                      </td>
                      <td>
                        <div>
                          <p className="font-medium">{invoice.patientName}</p>
                          <p className="text-sm text-slate-500">{invoice.patientPhone}</p>
                        </div>
                      </td>
                      <td>
                        <span className="font-bold text-emerald-700">₹{invoice.totalAmount?.toLocaleString()}</span>
                      </td>
                      <td>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          invoice.status === 'paid' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : invoice.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-100'
                            : 'bg-rose-50 text-rose-700 border border-rose-100'
                        }`}>
                          {invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}
                        </span>
                      </td>
                      <td className="text-sm text-slate-600">
                        {invoice.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                      </td>
                      <td>
                        <div className="flex space-x-2">
                          <Link
                            to={`/receptionist/billing/invoices/${invoice.id}`}
                            className="text-blue-700 hover:text-blue-800"
                            title="View Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/receptionist/billing/invoices/${invoice.id}/download`}
                            className="text-emerald-700 hover:text-emerald-800"
                            title="Download PDF"
                          >
                            <Download className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
    </PageShell>
  )
}
