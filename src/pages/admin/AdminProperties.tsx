import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Eye, 
  Trash2,
  MapPin,
  Star
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { CommissionDialog } from '@/components/admin/CommissionDialog';

interface Property {
  id: string;
  name: string;
  city: string;
  country: string;
  property_type: string;
  status: string;
  is_published: boolean;
  rating: number | null;
  review_count: number | null;
  cover_image: string | null;
  created_at: string;
  commission_percentage: number;
}

export default function AdminProperties() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [commissionProperty, setCommissionProperty] = useState<Property | null>(null);
  const [savingCommission, setSavingCommission] = useState(false);

  useEffect(() => {
    fetchProperties();
  }, [user, isAdmin]);

  const fetchProperties = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false });

      if (!isAdmin) {
        query = query.eq('owner_id', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;
      // The commission is kept in an admin-only record; owners never receive it.
      const commissions = new Map<string, number>();
      if (isAdmin) {
        const { data: rows, error: commissionError } = await supabase.from('property_commissions').select('property_id, commission_percentage');
        if (commissionError) throw commissionError;
        (rows || []).forEach(r => commissions.set(r.property_id, Number(r.commission_percentage)));
      }
      setProperties((data || []).map(p => ({ ...p, commission_percentage: commissions.get(p.id) ?? 0 })));
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast({
        title: 'Error',
        description: 'Failed to load properties',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this property?')) return;

    try {
      const { error } = await supabase
        .from('properties')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setProperties(properties.filter(p => p.id !== id));
      toast({
        title: 'Property deleted',
        description: 'The property has been removed successfully'
      });
    } catch (error) {
      console.error('Error deleting property:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete property',
        variant: 'destructive'
      });
    }
  };

  const handlePublishToggle = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('properties')
        .update({ is_published: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      setProperties(properties.map(p => 
        p.id === id ? { ...p, is_published: !currentStatus } : p
      ));

      toast({
        title: currentStatus ? 'Property unpublished' : 'Property published',
        description: currentStatus 
          ? 'The property is now hidden from guests'
          : 'The property is now visible to guests'
      });
    } catch (error) {
      console.error('Error updating property:', error);
      toast({
        title: 'Error',
        description: !isAdmin && !currentStatus ? 'This property is waiting for admin approval before it can be published.' : 'Failed to update property',
        variant: 'destructive'
      });
    }
  };

  // Admin approval: save the commission and, for an unpublished property, publish it.
  const handleSaveCommission = async (commissionPercentage: number) => {
    if (!commissionProperty) return;
    setSavingCommission(true);
    try {
      const { error: commissionError } = await supabase.from('property_commissions')
        .upsert({ property_id: commissionProperty.id, commission_percentage: commissionPercentage, updated_at: new Date().toISOString() });
      if (commissionError) throw commissionError;
      const { error } = await supabase
        .from('properties')
        .update({ is_published: true, status: 'approved' })
        .eq('id', commissionProperty.id);
      if (error) throw error;
      setProperties(properties.map(p => p.id === commissionProperty.id
        ? { ...p, commission_percentage: commissionPercentage, is_published: true, status: 'approved' } : p));
      toast({
        title: commissionProperty.is_published ? 'Commission saved' : 'Property approved',
        description: `Guests now see prices with ${commissionPercentage}% commission included`
      });
      setCommissionProperty(null);
    } catch (error) {
      console.error('Error saving commission:', error);
      toast({ title: 'Error', description: 'Failed to save commission', variant: 'destructive' });
    } finally {
      setSavingCommission(false);
    }
  };

  const filteredProperties = properties.filter(property =>
    property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (property: Property) => {
    if (property.is_published) {
      return <Badge className="bg-green-500/10 text-green-600 hover:bg-green-500/20">Published</Badge>;
    }
    if (property.status === 'pending') {
      return <Badge variant="secondary">Pending Review</Badge>;
    }
    return <Badge variant="outline">Draft</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="heading-section text-foreground">Properties</h1>
          <p className="text-muted-foreground mt-1">
            Manage your property listings ({properties.length} total)
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/properties/new">
            <Plus className="w-4 h-4 mr-2" />
            Add Property
          </Link>
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search properties..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Properties Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Loading properties...
                  </TableCell>
                </TableRow>
              ) : filteredProperties.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="text-muted-foreground">
                      {searchTerm 
                        ? 'No properties match your search'
                        : 'No properties yet. Add your first property!'}
                    </div>
                    {!searchTerm && (
                      <Button asChild className="mt-4">
                        <Link to="/admin/properties/new">
                          <Plus className="w-4 h-4 mr-2" />
                          Add Property
                        </Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                filteredProperties.map((property) => (
                  <TableRow key={property.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden">
                          {property.cover_image ? (
                            <img 
                              src={property.cover_image} 
                              alt={property.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              📷
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{property.name}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        {property.city}, {property.country}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{property.property_type}</TableCell>
                    <TableCell>
                      {property.rating ? (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          {property.rating.toFixed(1)}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(property)}
                      {isAdmin && <p className="text-xs text-muted-foreground mt-1">Commission {Number(property.commission_percentage)}%</p>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(property.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to={`/property/${property.id}`}>
                              <Eye className="w-4 h-4 mr-2" />
                              View
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/admin/properties/${property.id}`}>
                              <Edit className="w-4 h-4 mr-2" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => isAdmin && !property.is_published
                              ? setCommissionProperty(property)
                              : handlePublishToggle(property.id, property.is_published)}
                          >
                            {property.is_published ? 'Unpublish' : 'Publish'}
                          </DropdownMenuItem>
                          {isAdmin && property.is_published && (
                            <DropdownMenuItem onClick={() => setCommissionProperty(property)}>
                              Set Commission
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            className="text-destructive"
                            onClick={() => handleDelete(property.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CommissionDialog
        property={commissionProperty}
        busy={savingCommission}
        onClose={() => setCommissionProperty(null)}
        onSave={handleSaveCommission}
      />
    </div>
  );
}
