
import { useEffect, useState } from "react";
import axios from "axios";
import AdminSidebar from "../../components/admin/AdminSidebar";
import "./AdminReviewsPage.css";

function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRating, setSelectedRating] = useState("All");

  const fetchReviews = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await axios.get(
        "http://localhost:5000/api/reviews/admin/all-reviews",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setReviews(response.data.reviews || []);
      setTotalReviews(response.data.totalReviews || 0);
      setAverageRating(response.data.averageRating || 0);

    } catch (err) {
      console.error("Admin reviews error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to load customer reviews."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // Rating counts
  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter(
      (review) => review.rating === star
    ).length,
  }));

  // Search and rating filter
  const filteredReviews = reviews.filter((review) => {
    const productName = review.partId?.partName || "";
    const customerName = review.customerId?.name || "";
    const comment = review.comment || "";

    const matchesSearch =
      productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comment.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRating =
      selectedRating === "All" ||
      review.rating === Number(selectedRating);

    return matchesSearch && matchesRating;
  });

  const renderStars = (rating) => (
    <span className="admin-review-stars">
      {"★".repeat(rating)}
      <span className="admin-empty-stars">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );

  return (
    <div className="admin-reviews-page">

      <AdminSidebar />

      <main className="admin-reviews-content">

        {/* PAGE HEADER */}

        <div className="admin-reviews-header">
          <h1>
            <span className="admin-reviews-title-icon">★</span>
            Customer Reviews
          </h1>

          <p>
            Monitor customer feedback and ratings across all vendors.
          </p>
        </div>

        {/* SUMMARY CARDS */}

        <div className="admin-review-summary">

          <div className="admin-summary-card">
            <h3>Total Reviews</h3>
            <h2>{totalReviews}</h2>
            <p>Customer feedback received</p>
          </div>

          <div className="admin-summary-card">
            <h3>Average Rating</h3>
            <h2>{averageRating.toFixed(1)} / 5</h2>
            {renderStars(Math.round(averageRating))}
          </div>

          <div className="admin-summary-card">
            <h3>Reviewed Products</h3>
            <h2>
              {
                new Set(
                  reviews
                    .map((review) => review.partId?._id)
                    .filter(Boolean)
                ).size
              }
            </h2>
            <p>Products with customer reviews</p>
          </div>

        </div>

        {/* RATING BREAKDOWN */}

        <div className="admin-rating-breakdown">

          <h2>Rating Breakdown</h2>

          {ratingCounts.map((item) => (

            <div className="admin-rating-row" key={item.star}>

              <span>{item.star} ★</span>

              <div className="admin-rating-progress">
                <div
                  className="admin-rating-fill"
                  style={{
                    width: totalReviews > 0
                      ? `${(item.count / totalReviews) * 100}%`
                      : "0%",
                  }}
                />
              </div>

              <span>{item.count}</span>

            </div>

          ))}

        </div>

        {/* ALL REVIEWS */}

        <div className="admin-review-list-section">

          <h2>All Customer Feedback</h2>

          <div className="admin-review-filters">

            <input
              type="text"
              placeholder="Search product, customer or comment..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={selectedRating}
              onChange={(e) => setSelectedRating(e.target.value)}
            >
              <option value="All">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

          </div>

          {loading ? (

            <p className="admin-review-message">
              Loading reviews...
            </p>

          ) : error ? (

            <p className="admin-review-error">
              {error}
            </p>

          ) : filteredReviews.length === 0 ? (

            <div className="admin-no-reviews">
              <h3>No Reviews Found</h3>
              <p>
                No reviews match your search or selected rating.
              </p>
            </div>

          ) : (

            <div className="admin-review-list">

              {filteredReviews.map((review) => (

                <div className="admin-review-card" key={review._id}>

                  <div className="admin-review-product">

                    {review.partId?.image ? (
                      <img
                        src={
                          review.partId.image.startsWith("http")
                            ? review.partId.image
                            : `http://localhost:5000/${review.partId.image.replace(/^\/+/, "")}`
                        }
                        alt={review.partId?.partName || "Product"}
                      />
                    ) : (
                      <div className="admin-review-no-image">
                        No Image
                      </div>
                    )}

                    <div>
                      <h3>
                        {review.partId?.partName || "Product"}
                      </h3>

                      <p>
                        Rs. {Number(review.partId?.price || 0).toLocaleString()}
                      </p>
                    </div>

                  </div>

                  <div className="admin-review-details">

                    <div className="admin-review-customer">
                      <strong>
                        {review.customerId?.name || "Customer"}
                      </strong>

                      <span>
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="admin-review-rating">
                      {renderStars(review.rating)}
                      <span>{review.rating}/5</span>
                    </div>

                    <p className="admin-review-comment">
                      {review.comment}
                    </p>

                  </div>

                </div>

              ))}

            </div>

          )}

        </div>

      </main>
    </div>
  );
}

export default AdminReviewsPage;
