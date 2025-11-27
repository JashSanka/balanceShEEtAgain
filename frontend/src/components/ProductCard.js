import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Edit2, Save, X, TrendingUp, Trash2 } from 'lucide-react';

export default function ProductCard({ product, onUpdate, onDelete, showActions = true }) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: product.name,
    price: product.price,
    units_sold: product.units_sold,
    revenue: product.revenue,
    cost: product.cost,
    growth_rate: product.growth_rate * 100 // Convert to percentage
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: parseFloat(value) || value });
  };

  const handleSave = () => {
    const updatedData = {
      ...formData,
      growth_rate: formData.growth_rate / 100 // Convert back to decimal
    };
    onUpdate(product.id, updatedData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFormData({
      name: product.name,
      price: product.price,
      units_sold: product.units_sold,
      revenue: product.revenue,
      cost: product.cost,
      growth_rate: product.growth_rate * 100
    });
    setIsEditing(false);
  };

  const profit = product.revenue - product.cost;
  const profitMargin = product.revenue > 0 ? ((profit / product.revenue) * 100).toFixed(1) : 0;

  // Calculate forecast
  const forecastUnits = Math.round(product.units_sold * (1 + product.growth_rate));
  const forecastRevenue = forecastUnits * product.price;

  return (
    <div
      className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
      data-testid={`product-card-${product.id}`}
    >
      <div className="flex items-start justify-between mb-4">
        {isEditing ? (
          <Input
            name="name"
            value={formData.name}
            onChange={handleChange}
            data-testid="product-name-input"
            className="text-xl font-bold flex-1 mr-2"
          />
        ) : (
          <div>
            <h3 className="text-xl font-bold text-gray-900" data-testid="product-name">
              {product.name}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-gray-600">Growth Rate:</span>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-green-600">
                <TrendingUp className="w-4 h-4" />
                {(product.growth_rate * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        {showActions && (
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <Button
                  size="sm"
                  data-testid="save-product-button"
                  onClick={handleSave}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Save className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="cancel-edit-button"
                  onClick={handleCancel}
                >
                  <X className="w-4 h-4" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="edit-product-button"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  data-testid="delete-product-button"
                  onClick={() => onDelete(product.id)}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {isEditing ? (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs text-gray-600">Price ($)</Label>
            <Input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              data-testid="product-price-input"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-gray-600">Units Sold</Label>
            <Input
              type="number"
              name="units_sold"
              value={formData.units_sold}
              onChange={handleChange}
              data-testid="product-units-input"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-gray-600">Revenue ($)</Label>
            <Input
              type="number"
              name="revenue"
              value={formData.revenue}
              onChange={handleChange}
              data-testid="product-revenue-input"
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-gray-600">Cost ($)</Label>
            <Input
              type="number"
              name="cost"
              value={formData.cost}
              onChange={handleChange}
              data-testid="product-cost-input"
              className="mt-1"
            />
          </div>
          <div className="col-span-2">
            <Label className="text-xs text-gray-600">Growth Rate (%)</Label>
            <Input
              type="number"
              name="growth_rate"
              value={formData.growth_rate}
              onChange={handleChange}
              data-testid="product-growth-input"
              step="0.1"
              className="mt-1"
            />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <div className="text-xs text-gray-600 mb-1">Price</div>
              <div className="text-lg font-semibold text-gray-900" data-testid="product-price">
                ${product.price.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">Units Sold</div>
              <div className="text-lg font-semibold text-gray-900" data-testid="product-units">
                {product.units_sold.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">Revenue</div>
              <div className="text-lg font-semibold text-blue-600" data-testid="product-revenue">
                ${product.revenue.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-600 mb-1">Cost</div>
              <div className="text-lg font-semibold text-gray-900" data-testid="product-cost">
                ${product.cost.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Profit & Forecast */}
          <div className="border-t border-gray-200 pt-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Profit</span>
              <span
                className={`text-sm font-semibold ${
                  profit >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
                data-testid="product-profit"
              >
                ${profit.toLocaleString()} ({profitMargin}%)
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Forecast (Next Period)</span>
              <span className="text-sm font-semibold text-purple-600" data-testid="product-forecast">
                {forecastUnits} units / ${forecastRevenue.toLocaleString()}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}