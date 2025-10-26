'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Image, FileText, LogOut, Menu, X, Eye, BarChart3 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../../lib/supabase'
import { Product, BlogPost } from '../../../types'

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'products' | 'blog' | 'stats'>('products')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([])
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalPosts: 0,
    totalViews: 0
  })
  const router = useRouter()

  useEffect(() => {
    checkUser()
    fetchData()
  }, [])

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/admin/login')
    } else {
      setUser(user)
    }
  }

  const fetchData = async () => {
    const [productsRes, blogRes] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('blog_posts').select('*').order('created_at', { ascending: false })
    ])
    
    setProducts(productsRes.data || [])
    setBlogPosts(blogRes.data || [])
    setStats({
      totalProducts: productsRes.data?.length || 0,
      totalPosts: blogRes.data?.length || 0,
      totalViews: 0 // Puedes implementar tracking de vistas
    })
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <motion.div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 transition-transform duration-300`}
        initial={false}
      >
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">Óptica Admin</h1>
              <p className="text-sm text-gray-600">Panel de control</p>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-2">
          {[
            { id: 'products', label: 'Productos', icon: Image },
            { id: 'blog', label: 'Blog', icon: FileText },
            { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`w-full flex items-center px-4 py-3 rounded-xl transition-all duration-200 ${
                  activeTab === item.id 
                    ? 'bg-blue-100 text-blue-600 shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                }`}
              >
                <Icon className="w-5 h-5 mr-3" />
                <span className="font-medium">{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-gray-200">
          <div className="flex items-center space-x-3 mb-4 p-3 bg-gray-50 rounded-xl">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {user?.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{user?.email}</p>
              <p className="text-xs text-gray-600">Administrador</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors font-medium"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Cerrar Sesión
          </button>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="lg:ml-64">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="flex items-center justify-between p-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
            
            <div className="flex items-center space-x-4">
              <span className="text-gray-700 font-medium">Bienvenido, {user?.email}</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6">
          {activeTab === 'products' && (
            <ProductManagement 
              products={products} 
              onRefresh={fetchData}
            />
          )}
          
          {activeTab === 'blog' && (
            <BlogManagement 
              posts={blogPosts} 
              onRefresh={fetchData}
            />
          )}
          
          {activeTab === 'stats' && (
            <StatsManagement stats={stats} />
          )}
        </main>
      </div>
    </div>
  )
}

// Componente de Gestión de Productos
const ProductManagement = ({ products, onRefresh }: { products: Product[], onRefresh: () => void }) => {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'monturas' as const,
    image_url: ''
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.from('products').insert([{
      ...formData,
      price: parseFloat(formData.price)
    }])

    if (!error) {
      setShowForm(false)
      setFormData({ name: '', description: '', price: '', category: 'monturas', image_url: '' })
      onRefresh()
    }

    setLoading(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestión de Productos</h2>
          <p className="text-gray-600">Administra los productos de la óptica</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Producto</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Productos', value: products.length, color: 'blue' },
          { label: 'Monturas', value: products.filter(p => p.category === 'monturas').length, color: 'green' },
          { label: 'Cristales', value: products.filter(p => p.category === 'cristales').length, color: 'purple' },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div className={`text-${stat.color}-600 text-sm font-medium mb-2`}>{stat.label}</div>
            <div className="text-3xl font-bold text-gray-800">{stat.value}</div>
          </motion.div>
        ))}
      </div>

      {/* Formulario de Producto */}
      {showForm && (
        <motion.form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3 className="text-lg font-semibold mb-4">Agregar Nuevo Producto</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Nombre del producto"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <input
              type="number"
              placeholder="Precio"
              value={formData.price}
              onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
              className="px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              step="0.01"
              required
            />
            <select
              value={formData.category}
              onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as any }))}
              className="px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="monturas">Monturas</option>
              <option value="cristales">Cristales</option>
              <option value="chequeo">Chequeo</option>
            </select>
            <input
              type="url"
              placeholder="URL de la imagen"
              value={formData.image_url}
              onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
              className="px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <textarea
              placeholder="Descripción del producto"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent md:col-span-2"
              rows={3}
              required
            />
          </div>
          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={loading}
              className="bg-green-600 text-white px-6 py-3 rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors font-medium"
            >
              {loading ? 'Guardando...' : 'Guardar Producto'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="bg-gray-500 text-white px-6 py-3 rounded-xl hover:bg-gray-600 transition-colors font-medium"
            >
              Cancelar
            </button>
          </div>
        </motion.form>
      )}

      {/* Lista de Productos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <motion.div
            key={product.id}
            className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <img 
              src={product.image_url} 
              alt={product.name}
              className="w-full h-48 object-cover"
            />
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-lg text-gray-800">{product.name}</h3>
                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full capitalize">
                  {product.category}
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
              <div className="flex justify-between items-center">
                <span className="text-blue-600 font-bold text-lg">${product.price}</span>
                <span className="text-gray-500 text-sm">
                  {new Date(product.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {products.length === 0 && !showForm && (
        <motion.div
          className="text-center py-12 bg-white rounded-2xl shadow-lg border border-gray-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Image className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay productos</h3>
          <p className="text-gray-500">Comienza agregando tu primer producto.</p>
        </motion.div>
      )}
    </motion.div>
  )
}

// Componente de Gestión del Blog
const BlogManagement = ({ posts, onRefresh }: { posts: BlogPost[], onRefresh: () => void }) => {
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    image_url: '',
    author: 'Administrador'
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { error } = await supabase.from('blog_posts').insert([formData])

    if (!error) {
      setShowForm(false)
      setFormData({ title: '', content: '', image_url: '', author: 'Administrador' })
      onRefresh()
    }

    setLoading(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestión del Blog</h2>
          <p className="text-gray-600">Administra los artículos del blog</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center space-x-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Artículo</span>
        </button>
      </div>

      {/* Stats */}
      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
        <div className="text-blue-600 text-sm font-medium mb-2">Total Artículos</div>
        <div className="text-3xl font-bold text-gray-800">{posts.length}</div>
      </div>

      {/* Formulario de Blog */}
      {showForm && (
        <motion.form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3 className="text-lg font-semibold mb-4">Nuevo Artículo del Blog</h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Título del artículo"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <input
              type="url"
              placeholder="URL de la imagen"
              value={formData.image_url}
              onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <textarea
              placeholder="Contenido del artículo"
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={8}
              required
            />
          </div>
          <div className="flex gap-3 mt-6">
            <button
              type="submit"
              disabled={loading}
              className="bg-green-600 text-white px-6 py-3 rounded-xl hover:bg-green-700 disabled:opacity-50 transition-colors font-medium"
            >
              {loading ? 'Publicando...' : 'Publicar Artículo'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="bg-gray-500 text-white px-6 py-3 rounded-xl hover:bg-gray-600 transition-colors font-medium"
            >
              Cancelar
            </button>
          </div>
        </motion.form>
      )}

      {/* Lista de Artículos */}
      <div className="space-y-6">
        {posts.map((post) => (
          <motion.article
            key={post.id}
            className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="md:flex">
              <img 
                src={post.image_url} 
                alt={post.title}
                className="md:w-48 h-48 object-cover"
              />
              <div className="p-6 flex-1">
                <h3 className="text-xl font-semibold mb-3 text-gray-800">{post.title}</h3>
                <p className="text-gray-600 mb-4 line-clamp-3">{post.content}</p>
                <div className="flex justify-between items-center text-sm text-gray-500">
                  <span>Por: {post.author}</span>
                  <span>{new Date(post.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      {posts.length === 0 && !showForm && (
        <motion.div
          className="text-center py-12 bg-white rounded-2xl shadow-lg border border-gray-200"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay artículos</h3>
          <p className="text-gray-500">Comienza creando tu primer artículo.</p>
        </motion.div>
      )}
    </motion.div>
  )
}

// Componente de Estadísticas
const StatsManagement = ({ stats }: { stats: any }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Estadísticas</h2>
        <p className="text-gray-600">Resumen general de la plataforma</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Productos', value: stats.totalProducts, icon: Image, color: 'blue' },
          { label: 'Artículos del Blog', value: stats.totalPosts, icon: FileText, color: 'green' },
          { label: 'Vistas Totales', value: stats.totalViews, icon: Eye, color: 'purple' },
        ].map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={stat.label}
              className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className={`text-${stat.color}-600 text-sm font-medium`}>{stat.label}</div>
                  <div className="text-3xl font-bold text-gray-800">{stat.value}</div>
                </div>
                <div className={`w-12 h-12 bg-${stat.color}-100 rounded-xl flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 text-${stat.color}-600`} />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">Actividad Reciente</h3>
        <div className="text-gray-500 text-center py-8">
          <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p>Las estadísticas detalladas estarán disponibles próximamente.</p>
        </div>
      </div>
    </motion.div>
  )
}