import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import PageShell from '../../../components/ui/PageShell'
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  Eye, 
  Download, 
  Edit, 
  Trash2,
  DollarSign,
  FileText,
  Calendar,
  User,
  Phone,
  CreditCard,
  Banknote, 
  Globe,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react'

export default function InvoiceList() {
  const [invoices, setInvoices] = useState([])
  const [filteredInvoices, setFilteredInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const invoicesRef = collection(db, 'invoices')
        const q = query(invoicesRef, orderBy('createdAt', 'desc'))
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
          const invoicesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          setInvoices(invoicesData)
          setFilteredInvoices(invoicesData)
          setLoading(false)
        })
        
        return unsubscribe
      } catch (error) {
        console.error('Error fetching invoices:', error)
        setLoading(false)
      }
    }
    
    fetchInvoices()
  }, [])

  // Filter and search invoices
  useEffect(() => {
    let filtered = [...invoices]

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(invoice =>
        invoice.patientName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.patientPhone?.includes(searchQuery) ||
        invoice.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === statusFilter)
    }

    // Date filter
    if (dateFilter !== 'all') {
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      
      switch (dateFilter) {
        case 'today': {
          filtered = filtered.filter(invoice => {
            const invoiceDate = invoice.createdAt?.toDate?.() || new Date(invoice.createdAt)
            return invoiceDate >= startOfDay
          })
          break
        }
        case 'week': {
          const weekAgo = new Date(startOfDay.getTime() - 7 * 24 * 60 * 60 * 1000)
          filtered = filtered.filter(invoice => {
            const invoiceDate = invoice.createdAt?.toDate?.() || new Date(invoice.createdAt)
            return invoiceDate >= weekAgo
          })
          break
        }
        case 'month': {
          const monthAgo = new Date(startOfDay.getTime() - 30 * 24 * 60 * 60 * 1000)
          filtered = filtered.filter(invoice => {
            const invoiceDate = invoice.createdAt?.toDate?.() || new Date(invoice.createdAt)
            return invoiceDate >= monthAgo
          })
          break
        }
      }
    }

    // Sort invoices
    filtered.sort((a, b) => {
      let aValue, bValue
      
      switch (sortBy) {
        case 'date':
          aValue = a.createdAt?.toDate?.() || new Date(a.createdAt)
          bValue = b.createdAt?.toDate?.() || new Date(b.createdAt)
          break
        case 'amount':
          aValue = a.totalAmount || 0
          bValue = b.totalAmount || 0
          break
        case 'name':
          aValue = a.patientName || ''
          bValue = b.patientName || ''
          break
        default:
          aValue = a.createdAt?.toDate?.() || new Date(a.createdAt)
          bValue = b.createdAt?.toDate?.() || new Date(b.createdAt)
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1
      } else {
        return aValue < bValue ? 1 : -1
      }
    })

    setFilteredInvoices(filtered)
  }, [invoices, searchQuery, statusFilter, dateFilter, sortBy, sortOrder])

  // Get status icon and color
  const getStatusIcon = (status) => {
    switch (status) {
      case 'paid':
        return { icon: CheckCircle, color: 'text-green-400', bgColor: 'bg-green-500/20' }
      case 'pending':
        return { icon: Clock, color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' }
      case 'overdue':
        return { icon: AlertCircle, color: 'text-red-400', bgColor: 'bg-red-500/20' }
      default:
        return { icon: Clock, color: 'text-slate-400', bgColor: 'bg-slate-500/20' }
    }
  }

  // Get payment method icon
  const getPaymentMethodIcon = (method) => {
    switch (method) {
             case 'cash':
         return { icon: Banknote, color: 'text-green-400' }
      case 'card':
        return { icon: CreditCard, color: 'text-blue-400' }
      case 'online':
        return { icon: Globe, color: 'text-purple-400' }
      default:
        return { icon: DollarSign, color: 'text-slate-400' }
    }
  }

  if (loading) {
    return (
      <div className="app-bg flex items-center justify-center p-6">
        <div className="card p-10 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-800 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading invoices…</p>
        </div>
      </div>
    )
  }

  return (
    <PageShell
      title="Invoice Management"
      subtitle="View and manage all invoices"
      icon={<FileText className="w-6 h-6 text-slate-800" />}
      actions={
        <div className="flex gap-2">
          <Link to="/receptionist/billing" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <Link to="/receptionist/billing/create" className="btn btn-primary">
            Create invoice
          </Link>
        </div>
      }
    >
      {/* Filters and Search */}
      <div className="card p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="lg:col-span-2">
              <label className="form-label mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by patient name, phone, or invoice number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input !rounded-lg !py-2.5 !pl-10"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <label className="form-label mb-2">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input !rounded-lg !py-2.5"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>

            {/* Date Filter */}
            <div>
              <label className="form-label mb-2">Date Range</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="input !rounded-lg !py-2.5"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>
            </div>

            {/* Sort */}
            <div>
              <label className="form-label mb-2">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input !rounded-lg !py-2.5"
              >
                <option value="date">Date</option>
                <option value="amount">Amount</option>
                <option value="name">Patient Name</option>
              </select>
            </div>
          </div>

          {/* Sort Order Toggle */}
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="btn btn-secondary !py-1.5 !px-3"
            >
              {sortOrder === 'asc' ? '↑ Ascending' : '↓ Descending'}
            </button>
          </div>
        </div>

        {/* Invoice Count */}
        <div className="mb-4">
          <p className="text-slate-600">
            Showing {filteredInvoices.length} of {invoices.length} invoices
          </p>
        </div>

        {/* Invoices Table */}
        <div className="card p-6">
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-14 h-14 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-700 font-semibold">No invoices found</p>
              <p className="text-slate-600 text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Patient</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment Method</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => {
                    const statusInfo = getStatusIcon(invoice.status)
                    const StatusIcon = statusInfo.icon
                    const paymentMethodInfo = getPaymentMethodIcon(invoice.paymentMethod)
                    const PaymentMethodIcon = paymentMethodInfo.icon

                    return (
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
                          <div className="flex items-center space-x-2">
                            <StatusIcon className={`w-4 h-4 ${statusInfo.color}`} />
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusInfo.bgColor} ${statusInfo.color}`}>
                              {invoice.status?.charAt(0).toUpperCase() + invoice.status?.slice(1)}
                            </span>
                          </div>
                        </td>
                        <td>
                          {invoice.paymentMethod ? (
                            <div className="flex items-center space-x-2">
                              <PaymentMethodIcon className={`w-4 h-4 ${paymentMethodInfo.color}`} />
                              <span className="text-sm capitalize">{invoice.paymentMethod}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-sm">Not specified</span>
                          )}
                        </td>
                        <td className="text-sm text-slate-600">
                          {invoice.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                        </td>
                        <td>
                          <div className="flex space-x-2">
                            <Link
                              to={`/receptionist/billing/invoices/${invoice.id}`}
                              className="text-blue-700 hover:text-blue-800 p-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View Invoice"
                            >
                              <Eye className="w-4 h-4" />
                            </Link>
                            <Link
                              to={`/receptionist/billing/invoices/${invoice.id}/download`}
                              className="text-emerald-700 hover:text-emerald-800 p-1.5 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </Link>
                            <Link
                              to={`/receptionist/billing/invoices/${invoice.id}/edit`}
                              className="text-amber-700 hover:text-amber-800 p-1.5 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Edit Invoice"
                            >
                              <Edit className="w-4 h-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-6 flex justify-center">
          <div className="flex space-x-4">
            <button
              onClick={() => {
                setSearchQuery('')
                setStatusFilter('all')
                setDateFilter('all')
                setSortBy('date')
                setSortOrder('desc')
              }}
              className="btn btn-secondary"
            >
              Clear Filters
            </button>
            <Link
              to="/receptionist/billing"
              className="btn btn-primary"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
    </PageShell>
  )
}
