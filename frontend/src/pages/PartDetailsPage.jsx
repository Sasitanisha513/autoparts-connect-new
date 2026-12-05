import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";

import axios from "axios";
import { toast } from "react-toastify";
import Header from "../components/Header";

import "./PartDetailsPage.css";


function PartDetailsPage() {

  const { id } = useParams();

  const navigate = useNavigate();
const location = useLocation();

const isVendorInventoryView =
  location.search.includes("from=vendor-inventory");

  // ==========================
  // PRODUCT STATE
  // ==========================

  const [part, setPart] =
    useState(null);


  // ==========================
  // LOADING STATE
  // ==========================

  const [loading, setLoading] =
    useState(true);


  // ==========================
  // ERROR STATE
  // ==========================

  const [error, setError] =
    useState("");


  // ==========================
  // REVIEW STATES
  // ==========================

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [eligibleOrders, setEligibleOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);


  // ==========================
  // GET PRODUCT FROM MONGODB
  // ==========================

  useEffect(() => {

    const getPartDetails =
      async () => {

        try {

          setLoading(true);

          setError("");


          const response =
            await axios.get(

              `http://localhost:5000/api/parts/${id}`

            );


          setPart(
            response.data
          );


        } catch (error) {

          console.log(

            "Part loading error:",

            error

          );


          setError(

            error.response?.data?.message ||

            "Product details could not be loaded."

          );


        } finally {

          setLoading(false);

        }

      };


    getPartDetails();


  }, [id]);


  // ==========================
  // GET CUSTOMER REVIEWS
  // ==========================

  const getReviews = async () => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/reviews/part/${id}`
      );

      setReviews(response.data.reviews || []);
      setAverageRating(response.data.averageRating || 0);
      setTotalReviews(response.data.totalReviews || 0);

    } catch (error) {
      console.log("Review loading error:", error);
    }
  };


  // ==========================
  // GET ELIGIBLE ORDERS
  // ==========================

  const getEligibleOrders = async () => {
    const token = localStorage.getItem("token");

    if (
      localStorage.getItem("role") !== "customer" ||
      !token ||
      isVendorInventoryView
    ) {
      return;
    }

    try {
      const response = await axios.get(
        `http://localhost:5000/api/reviews/eligible-orders/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setEligibleOrders(response.data || []);

      if (response.data.length > 0) {
        setSelectedOrder(response.data[0]._id);
      }

    } catch (error) {
      console.log("Eligible orders error:", error);
    }
  };


  // ==========================
  // LOAD REVIEWS
  // ==========================

  useEffect(() => {
    getReviews();
    getEligibleOrders();
  }, [id]);


  // ==========================
  // SUBMIT REVIEW
  // ==========================

  const handleSubmitReview = async (e) => {
    e.preventDefault();

    if (!selectedOrder || !comment.trim()) {
      toast.error("Please select an order and write a comment.");
      return;
    }

    try {
      setReviewLoading(true);

      const response = await axios.post(
        "http://localhost:5000/api/reviews",
        {
          partId: id,
          orderId: selectedOrder,
          rating,
          comment: comment.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      toast.success(response.data.message);

      setComment("");
      setRating(5);

      await getReviews();
      await getEligibleOrders();

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Failed to submit review."
      );
    } finally {
      setReviewLoading(false);
    }
  };

  // ==========================
  // IMAGE URL
  // ==========================

  const getImageUrl = (
    image
  ) => {

    if (!image) {

      return "";

    }


    // New uploaded images

    if (
      image.startsWith(
        "/uploads/"
      )
    ) {

      return (

        `http://localhost:5000${image}`

      );

    }


    // Full image URL

    if (

      image.startsWith(
        "http://"
      )

      ||

      image.startsWith(
        "https://"
      )

    ) {

      return image;

    }


    return image;

  };


  // ==========================
  // LOADING PAGE
  // ==========================

  if (loading) {

    return (

      <>

        <Header />


        <div className="details-page">

          <h2>

            Loading product details...

          </h2>

        </div>

      </>

    );

  }


  // ==========================
  // PRODUCT NOT FOUND
  // ==========================

  if (
    error ||
    !part
  ) {

    return (

      <>

        <Header />


        <div className="details-page">

          <h2>

            Part Not Found

          </h2>


          <p>

            {
              error ||
              "This product is unavailable."
            }

          </p>


          <Link to="/parts">

            ← Back to Parts

          </Link>

        </div>

      </>

    );

  }


  // ==========================
  // PRODUCT AVAILABILITY
  // ==========================

  const isAvailable =

    part.availability !== false

    &&

    Number(
      part.stock
    ) > 0;

    const handleAddToCart = () => {
if (!isAvailable) {

  toast.error(
    "This product is currently out of stock and cannot be added to your cart."
  );

  return;

}
  const cart = JSON.parse(localStorage.getItem("cart")) || [];

  const existingItem = cart.find(
    (item) => item._id === part._id
  );

  if (existingItem) {

  if (existingItem.quantity >= part.stock) {

    toast.error(
      `Only ${part.stock} item(s) are available in stock.`
    );

    return;

  }

  existingItem.quantity += 1;

} else {

  cart.push({
    _id: part._id,
    name: part.partName,
    image: part.image,
    price: part.price,
    quantity: 1,
  });

}
  localStorage.setItem(
    "cart",
    JSON.stringify(cart)
  );

toast.success("Product added to cart successfully.");

  navigate("/cart");

};

  return (

    <>

      <Header />


      <div className="details-page">


        {/* BREADCRUMB */}

        <div className="breadcrumb">


          <Link to="/">

            Home

          </Link>


          <span>

            ›

          </span>


          <Link to="/parts">

            Parts

          </Link>


          <span>

            ›

          </span>


          <span>

            {
              part.partName
            }

          </span>


        </div>


        <div className="details-container">


          {/* PRODUCT IMAGE */}

          <div className="details-image">


            {

              part.image

              ? (

                <img

                  src={

                    getImageUrl(
                      part.image
                    )

                  }

                  alt={

                    part.partName

                  }

                />

              )

              : (

                <div>

                  No Product Image

                </div>

              )

            }


          </div>


          {/* PRODUCT DETAILS */}

          <div className="details-content">


            <h1>

              {
                part.partName
              }

            </h1>


            <p className="price">

              LKR{" "}

              {

                Number(

                  part.price

                ).toLocaleString()

              }

            </p>


            <div className="info-box">


              <p>

                <strong>

                  SKU :

                </strong>

                {" "}

                {

                  part.sku ||
                  "Not available"

                }

              </p>


              <p>

                <strong>

                  Condition :

                </strong>

                {" "}

                {

                  part.condition ===
                  "New"

                    ? "Brand New"

                    : part.condition

                }

              </p>


              <p>

                <strong>

                  Brand :

                </strong>

                {" "}

                {

                  part.brand ||
                  "Not available"

                }

              </p>


              <p>

                <strong>

                  Supplier :

                </strong>

                {" "}

                {

                  part.supplier

                }

              </p>


              <p>

                <strong>

                  Category :

                </strong>

                {" "}

                {

                  part.category

                }

              </p>


              <p>

                <strong>

                  Compatible Vehicle :

                </strong>

                {" "}

                {

                  part.vehicle

                }

              </p>


              <p>

                <strong>

                  Available Stock :

                </strong>

                {" "}

                {

                  part.stock

                }

              </p>
{!isAvailable && (
  <div className="out-of-stock-badge">
    Out of Stock
  </div>
)}

              <p>

                <strong>

                  Availability :

                </strong>

                {" "}

                {

                  isAvailable

                    ? "In Stock"

                    : "Out of Stock"

                }

              </p>


            </div>


            {/* DESCRIPTION */}

            <div className="description">


              <h3>

                Description

              </h3>


              <p>

                {

                  part.description

                  ||

                  `${part.partName} suitable for ${part.vehicle}.`

                }

              </p>


            </div>


            {/* BUTTONS */}
{/* CUSTOMER ONLY BUTTONS */}

{!isVendorInventoryView &&
  localStorage.getItem("role") !== "vendor" && (

  <div className="button-group">

    <button
      className="wishlist-btn"
      disabled={!isAvailable}
     onClick={handleAddToCart}
    >
      {isAvailable
        ? "Add to Cart"
        : "Out of Stock"}
    </button>

    <button
      className="contact-btn"
      disabled={!isAvailable}
      onClick={() => navigate("/checkout")}
    >
      Checkout
    </button>

  </div>

)}

           <Link
  to={
    isVendorInventoryView
      ? "/inventory"
      : "/parts"
  }
>
  <button className="back-btn">
    {isVendorInventoryView
      ? "← Back to Inventory"
      : "← Back to Parts"}
  </button>
</Link>

          </div>
</div>
        {/* ========================== */}
        {/* CUSTOMER REVIEWS */}
        {/* ========================== */}

        {!isVendorInventoryView && (
          <section className="reviews-section">

            <div className="reviews-heading">
              <h2>Customer Reviews & Ratings</h2>
              <p>See what our customers say about this product.</p>
            </div>
<div className="review-top-layout">
            {/* RATING SUMMARY */}

            <div className="rating-summary">
              <div className="rating-number">
                <h1>{averageRating.toFixed(1)}</h1>

                <div className="review-stars">
                  {"★".repeat(Math.round(averageRating))}
                  {"☆".repeat(5 - Math.round(averageRating))}
                </div>

                <p>Based on {totalReviews} reviews</p>
              </div>
            </div>

            {/* WRITE REVIEW */}

            {localStorage.getItem("role") === "customer" &&
              localStorage.getItem("token") && (

              <div className="write-review-card">

                <h3>Write Your Review</h3>

                {eligibleOrders.length > 0 ? (

                  <form onSubmit={handleSubmitReview}>

                    <label>Select Completed Order</label>

                    <select
                      value={selectedOrder}
                      onChange={(e) => setSelectedOrder(e.target.value)}
                      required
                    >
                      {eligibleOrders.map((order) => (
                        <option key={order._id} value={order._id}>
                          Order - {order._id.slice(-8)}
                        </option>
                      ))}
                    </select>

                    <label>Your Rating</label>

                    <div className="rating-selector">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={
                            star <= rating
                              ? "star-active"
                              : "star-inactive"
                          }
                          onClick={() => setRating(star)}
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    <label>Your Comment</label>

                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your experience..."
                      rows="4"
                      maxLength="1000"
                      required
                    />

                    <button
                      type="submit"
                      className="submit-review-btn"
                      disabled={reviewLoading}
                    >
                      {reviewLoading
                        ? "Submitting..."
                        : "Submit Review"}
                    </button>

                  </form>

                ) : (
                  <p className="review-notice">
                    You can write a review after purchasing this
                    product and completing your order.
                  </p>
                )}

              </div>
            )}
 </div>
            {/* DISPLAY REVIEWS */}

            <div className="customer-reviews">

              <h3>Customer Feedback</h3>

              {reviews.length > 0 ? (

                reviews.map((review) => (

                  <div className="review-card" key={review._id}>

                    <div className="review-card-top">

                      <div>
                        <h4>
                          {review.customerId?.name || "Customer"}
                        </h4>

                        <span className="verified-purchase">
                          ✓ Verified Purchase
                        </span>
                      </div>

                      <div className="review-stars">
                        {"★".repeat(review.rating)}
                        {"☆".repeat(5 - review.rating)}
                      </div>

                    </div>

                    <p className="review-comment">
                      {review.comment}
                    </p>

                    <span className="review-date">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>

                  </div>

                ))

              ) : (
                <p className="no-reviews">
                  No reviews yet. Be the first to review this product!
                </p>
              )}

            </div>

          </section>
        )}


        </div>


      

    </>

  );

}


export default PartDetailsPage;