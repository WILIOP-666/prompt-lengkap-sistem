import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useRequireAdmin } from '@/contexts/auth.context'
import { nfcService, type NFCCard } from '@/services/nfc.service'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  CreditCard,
  User,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  Settings,
  Eye,
  Edit,
  Trash2,
  UserPlus,
  UserMinus
} from 'lucide-react'

const createCardSchema = z.object({
  card_uid: z.string()
    .min(14, 'Card UID must be 14 characters')
    .max(14, 'Card UID must be 14 characters')
    .regex(/^[0-9A-Fa-f]{14}$/, 'Card UID must be a valid 14-character hex string'),
  notes: z.string().optional(),
})

const assignCardSchema = z.object({
  card_uid: z.string().min(1, 'Card UID is required'),
  user_nim: z.string().min(1, 'Student NIM is required'),
  notes: z.string().optional(),
})

type CreateCardForm = z.infer<typeof createCardSchema>
type AssignCardForm = z.infer<typeof assignCardSchema>

export default function NFCCardsPage() {
  useRequireAdmin()
  const navigate = useNavigate()

  const [cards, setCards] = useState<NFCCard[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [selectedCard, setSelectedCard] = useState<NFCCard | null>(null)

  // Statistics
  const [stats, setStats] = useState<any>(null)

  // Forms
  const createForm = useForm<CreateCardForm>({
    resolver: zodResolver(createCardSchema)
  })

  const assignForm = useForm<AssignCardForm>({
    resolver: zodResolver(assignCardSchema)
  })

  // Load cards and statistics
  useEffect(() => {
    loadCards()
    loadStatistics()
  }, [statusFilter, searchQuery])

  const loadCards = async () => {
    try {
      setLoading(true)
      setError(null)

      const filters: any = {}
      if (statusFilter !== 'all') {
        filters.status = statusFilter
      }
      if (searchQuery) {
        filters.search = searchQuery
      }

      const result = await nfcService.getAllCards(filters)

      if (result.error) {
        setError(result.error)
      } else {
        setCards(result.data || [])
      }
    } catch (error) {
      console.error('Load cards error:', error)
      setError('Failed to load NFC cards')
    } finally {
      setLoading(false)
    }
  }

  const loadStatistics = async () => {
    try {
      const statistics = await nfcService.getCardStatistics()
      setStats(statistics)
    } catch (error) {
      console.error('Load statistics error:', error)
    }
  }

  const handleCreateCard = async (data: CreateCardForm) => {
    try {
      setError(null)
      const result = await nfcService.createCard(data)

      if (result.success) {
        setSuccess('NFC card created successfully')
        setCreateDialogOpen(false)
        createForm.reset()
        loadCards()
        loadStatistics()
      } else {
        setError(result.error || 'Failed to create NFC card')
      }
    } catch (error) {
      console.error('Create card error:', error)
      setError('An unexpected error occurred')
    }
  }

  const handleAssignCard = async (data: AssignCardForm) => {
    try {
      setError(null)

      // First, find user by NIM
      const { data: user, error: userError } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('nim', data.user_nim)
        .single()

      if (userError || !user) {
        setError('Student not found with this NIM')
        return
      }

      const result = await nfcService.assignCard({
        card_uid: nfcService.sanitizeCardUID(data.card_uid),
        user_id: user.id,
        notes: data.notes
      })

      if (result.success) {
        setSuccess(`Card assigned to ${user.full_name} successfully`)
        setAssignDialogOpen(false)
        assignForm.reset()
        loadCards()
        loadStatistics()
      } else {
        setError(result.error || 'Failed to assign card')
      }
    } catch (error) {
      console.error('Assign card error:', error)
      setError('An unexpected error occurred')
    }
  }

  const handleUpdateCardStatus = async (cardUID: string, status: NFCCard['card_status']) => {
    try {
      setError(null)
      const result = await nfcService.updateCard(cardUID, { card_status: status })

      if (result.success) {
        setSuccess('Card status updated successfully')
        loadCards()
        loadStatistics()
      } else {
        setError(result.error || 'Failed to update card status')
      }
    } catch (error) {
      console.error('Update card status error:', error)
      setError('An unexpected error occurred')
    }
  }

  const handleUnassignCard = async (cardUID: string) => {
    if (!confirm('Are you sure you want to unassign this card?')) return

    try {
      setError(null)
      const result = await nfcService.unassignCard(cardUID)

      if (result.success) {
        setSuccess('Card unassigned successfully')
        loadCards()
        loadStatistics()
      } else {
        setError(result.error || 'Failed to unassign card')
      }
    } catch (error) {
      console.error('Unassign card error:', error)
      setError('An unexpected error occurred')
    }
  }

  const handleDeleteCard = async (cardUID: string) => {
    if (!confirm('Are you sure you want to delete this card? This action cannot be undone.')) return

    try {
      setError(null)
      const result = await nfcService.deleteCard(cardUID)

      if (result.success) {
        setSuccess('Card deleted successfully')
        loadCards()
        loadStatistics()
      } else {
        setError(result.error || 'Failed to delete card')
      }
    } catch (error) {
      console.error('Delete card error:', error)
      setError('An unexpected error occurred')
    }
  }

  const getStatusBadge = (status: NFCCard['card_status']) => {
    const variants = {
      active: 'default',
      inactive: 'secondary',
      lost: 'destructive',
      damaged: 'destructive',
      unassigned: 'outline'
    }

    return (
      <Badge variant={variants[status] as any}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getStatusIcon = (status: NFCCard['card_status']) => {
    const icons = {
      active: <CheckCircle className="h-4 w-4 text-green-500" />,
      inactive: <XCircle className="h-4 w-4 text-gray-500" />,
      lost: <AlertCircle className="h-4 w-4 text-red-500" />,
      damaged: <XCircle className="h-4 w-4 text-red-500" />,
      unassigned: <Clock className="h-4 w-4 text-yellow-500" />
    }

    return icons[status]
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            NFC Card Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage student NFC cards for attendance system
          </p>
        </div>
        <div className="flex space-x-2">
          <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Register New Card
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register New NFC Card</DialogTitle>
                <DialogDescription>
                  Enter the 14-character hex UID from the NFC card
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={createForm.handleSubmit(handleCreateCard)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="card_uid">Card UID *</Label>
                  <Input
                    id="card_uid"
                    placeholder="A1B2C3D4E5F678"
                    {...createForm.register('card_uid')}
                    className={createForm.formState.errors.card_uid ? 'border-red-500' : ''}
                  />
                  {createForm.formState.errors.card_uid && (
                    <p className="text-sm text-red-500">{createForm.formState.errors.card_uid.message}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    Format: 14-character hex string (e.g., A1B2C3D4E5F678)
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Input
                    id="notes"
                    placeholder="Card batch information"
                    {...createForm.register('notes')}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Register Card
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <UserPlus className="mr-2 h-4 w-4" />
                Assign Card
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign NFC Card to Student</DialogTitle>
                <DialogDescription>
                  Assign an unassigned card to a student
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={assignForm.handleSubmit(handleAssignCard)} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="assign_card_uid">Card UID *</Label>
                  <Input
                    id="assign_card_uid"
                    placeholder="A1B2C3D4E5F678"
                    {...assignForm.register('card_uid')}
                    className={assignForm.formState.errors.card_uid ? 'border-red-500' : ''}
                  />
                  {assignForm.formState.errors.card_uid && (
                    <p className="text-sm text-red-500">{assignForm.formState.errors.card_uid.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="user_nim">Student NIM *</Label>
                  <Input
                    id="user_nim"
                    placeholder="2021001234"
                    {...assignForm.register('user_nim')}
                    className={assignForm.formState.errors.user_nim ? 'border-red-500' : ''}
                  />
                  {assignForm.formState.errors.user_nim && (
                    <p className="text-sm text-red-500">{assignForm.formState.errors.user_nim.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assign_notes">Notes (Optional)</Label>
                  <Input
                    id="assign_notes"
                    placeholder="Assignment notes"
                    {...assignForm.register('notes')}
                  />
                </div>
                <Button type="submit" className="w-full">
                  Assign Card
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Total Cards</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Active</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-600">{stats.unassigned}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Unassigned</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Inactive</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-600">{stats.lost}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Lost</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-600">{stats.usedToday}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400">Used Today</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Alerts */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-200 bg-green-50 text-green-800">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by Card UID or student name/NIM..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Bulk Import
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Cards Table */}
      <Card>
        <CardHeader>
          <CardTitle>NFC Cards ({cards.length})</CardTitle>
          <CardDescription>
            Manage all registered NFC cards in the system
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : cards.length === 0 ? (
            <div className="text-center py-8">
              <CreditCard className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No cards found</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Get started by registering a new NFC card.
              </p>
              <div className="mt-6">
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Register New Card
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Card UID</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned To</TableHead>
                    <TableHead>Issued Date</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cards.map((card) => (
                    <TableRow key={card.id}>
                      <TableCell className="font-mono">
                        {nfcService.formatCardUID(card.card_uid)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(card.card_status)}
                          {getStatusBadge(card.card_status)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {card.profiles ? (
                          <div>
                            <div className="font-medium">{card.profiles.full_name}</div>
                            <div className="text-sm text-gray-500">{card.profiles.nim}</div>
                          </div>
                        ) : (
                          <span className="text-gray-500">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {card.issued_date ? (
                          new Date(card.issued_date).toLocaleDateString()
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {card.last_used ? (
                          new Date(card.last_used).toLocaleDateString()
                        ) : (
                          <span className="text-gray-500">Never</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedCard(card)
                              setViewDialogOpen(true)
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {card.card_status !== 'unassigned' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnassignCard(card.card_uid)}
                            >
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteCard(card.card_uid)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Card Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Card Details</DialogTitle>
          </DialogHeader>
          {selectedCard && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Card UID</Label>
                  <p className="font-mono">{nfcService.formatCardUID(selectedCard.card_uid)}</p>
                </div>
                <div>
                  <Label>Status</Label>
                  <div className="flex items-center space-x-2 mt-1">
                    {getStatusIcon(selectedCard.card_status)}
                    {getStatusBadge(selectedCard.card_status)}
                  </div>
                </div>
                <div>
                  <Label>Assigned To</Label>
                  <p>
                    {selectedCard.profiles ? (
                      <>
                        <div className="font-medium">{selectedCard.profiles.full_name}</div>
                        <div className="text-sm text-gray-500">{selectedCard.profiles.nim}</div>
                      </>
                    ) : (
                      <span className="text-gray-500">Unassigned</span>
                    )}
                  </p>
                </div>
                <div>
                  <Label>Created</Label>
                  <p>{new Date(selectedCard.created_at).toLocaleDateString()}</p>
                </div>
                <div>
                  <Label>Issued Date</Label>
                  <p>
                    {selectedCard.issued_date ? (
                      new Date(selectedCard.issued_date).toLocaleDateString()
                    ) : (
                      <span className="text-gray-500">Not issued</span>
                    )}
                  </p>
                </div>
                <div>
                  <Label>Last Used</Label>
                  <p>
                    {selectedCard.last_used ? (
                      new Date(selectedCard.last_used).toLocaleString()
                    ) : (
                      <span className="text-gray-500">Never</span>
                    )}
                  </p>
                </div>
              </div>
              {selectedCard.notes && (
                <div>
                  <Label>Notes</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selectedCard.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}