import { Link } from 'react-router-dom';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@components/common';
import { Search, Database, Shield, Zap } from 'lucide-react';

/**
 * Home page component
 */
export const Home = () => {
  const features = [
    {
      icon: <Search className="h-8 w-8 text-primary-600" />,
      title: 'Advanced Search',
      description: 'Search lab results by UHID, patient name, test name, or date range.',
    },
    {
      icon: <Database className="h-8 w-8 text-primary-600" />,
      title: 'Elasticsearch Powered',
      description: 'Lightning-fast queries powered by Elasticsearch for instant results.',
    },
    {
      icon: <Shield className="h-8 w-8 text-primary-600" />,
      title: 'Secure Access',
      description: 'Role-based authentication to protect sensitive patient data.',
    },
    {
      icon: <Zap className="h-8 w-8 text-primary-600" />,
      title: 'Real-time Updates',
      description: 'Get the latest lab results as soon as they are available.',
    },
  ];

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center">
        <h1 className="mb-4 text-4xl font-bold text-secondary-900 md:text-5xl">
          Lab Results Search Portal
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-lg text-secondary-600">
          Search and access lab results from the HIS DataLake with powerful filtering and instant
          results.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/dashboard">
            <Button size="lg" leftIcon={<Search className="h-5 w-5" />}>
              Start Searching
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="outline" size="lg">
              Sign In
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section>
        <h2 className="mb-8 text-center text-2xl font-bold text-secondary-900">Features</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <Card key={index} variant="bordered" padding="md">
              <CardHeader>
                <div className="mb-3">{feature.icon}</div>
                <CardTitle>{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-secondary-600">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="rounded-2xl bg-primary-600 p-8 text-center text-white md:p-12">
        <h2 className="mb-4 text-2xl font-bold md:text-3xl">Ready to get started?</h2>
        <p className="mx-auto mb-6 max-w-xl text-primary-100">
          Access lab results quickly and efficiently with our powerful search interface.
        </p>
        <Link to="/dashboard">
          <Button
            variant="secondary"
            size="lg"
            className="bg-white text-primary-600 hover:bg-primary-50"
          >
            Go to Dashboard
          </Button>
        </Link>
      </section>
    </div>
  );
};

export default Home;
