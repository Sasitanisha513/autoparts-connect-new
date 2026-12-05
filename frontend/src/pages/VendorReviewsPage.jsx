
import { useEffect, useState } from "react";
import axios from "axios";
import SupplierSidebar from "../components/SupplierSidebar";
import "./VendorReviewsPage.css";
import { FaStar } from "react-icons/fa";

function VendorReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [totalReviews, setTotalReviews] = useState(0);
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
        "http://localhost:5000/api/reviews/vendor/my-reviews",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setReviews(response.data.reviews || []);
      setTotalReviews(response.data.totalReviews || 0);

    } catch (err) {
      console.error("Failed to load vendor reviews:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load customer reviews."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        totalReviews
      : 0;
// Count reviews for each star rating
const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
  star,
  count: reviews.filter(
    (review) => review.rating === star
  ).length,
}));

// Search and filter reviews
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

  const renderStars = (rating) => {
    return (
      <span className="vendor-review-stars">
        {"★".repeat(rating)}
        <span className="empty-stars">
          {"★".repeat(5 - rating)}
        </span>
      </span>
    );
  };

  return (
    <div className="vendor-reviews-page">

      <SupplierSidebar />

      <main className="vendor-reviews-content">

        <div className="vendor-reviews-header">

  <h1>
    <FaStar className="reviews-header-icon" />
    Customer Reviews
  </h1>

  <p>
    View feedback and ratings received for your products.
  </p>

</div>

        {/* REVIEW SUMMARY */}

        <div className="vendor-review-summary">

          <div className="vendor-summary-card">
            <h3>Total Reviews</h3>
            <h2>{totalReviews}</h2>
            <p>Customer feedback received</p>

          </div>

          <div className="vendor-summary-card">
            <h3>Average Rating</h3>
            <h2>{averageRating.toFixed(1)} / 5</h2>
            <div>
              {renderStars(Math.round(averageRating))}
            </div>
          </div>

          <div className="vendor-summary-card">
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

<div className="vendor-rating-breakdown">

  <h2>Rating Breakdown</h2>

  {ratingCounts.map((item) => (

    <div className="rating-breakdown-row" key={item.star}>

      <span>{item.star} ★</span>

      <div className="rating-progress">
        <div
          className="rating-progress-fill"
          style={{
            width: totalReviews > 0
              ? `${(item.count / totalReviews) * 100}%`
              : "0%"
          }}
        />
      </div>

      <span>{item.count}</span>

    </div>

  ))}

</div>


        {/* CUSTOMER REVIEW LIST */}

        <div className="vendor-review-list-section">

          <h2>Customer Feedback</h2>

<div className="vendor-review-filters">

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

            <p className="vendor-review-message">
              Loading customer reviews...
            </p>

          ) : error ? (

            <p className="vendor-review-error">
              {error}
            </p>

) : filteredReviews.length === 0 ? (

           <div className="vendor-no-reviews">
  <h3>No Reviews Found</h3>
  <p>
    No reviews match your search or selected rating.
  </p>
</div>

          ) : (

            <div className="vendor-review-list">

            {filteredReviews.map((review) => (

                <div
                  className="vendor-review-card"
                  key={review._id}
                >

                  <div className="vendor-review-product">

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
                      <div className="vendor-review-no-image">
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

                  <div className="vendor-review-details">

                    <div className="vendor-review-customer">
                      <strong>
                        {review.customerId?.name || "Customer"}
                      </strong>

                      <span>
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="vendor-review-rating">
                      {renderStars(review.rating)}
                      <span>{review.rating}/5</span>
                    </div>

                    <p className="vendor-review-comment">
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

export default VendorReviewsPage;
