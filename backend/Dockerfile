FROM manimcommunity/manim:stable

# Switch to root to install dependencies
USER root

# Install Go
RUN apt-get update && apt-get install -y wget ffmpeg && \
    wget https://go.dev/dl/go1.23.4.linux-amd64.tar.gz && \
    tar -C /usr/local -xzf go1.23.4.linux-amd64.tar.gz && \
    rm go1.23.4.linux-amd64.tar.gz

# Add Go to PATH
ENV PATH=$PATH:/usr/local/go/bin

# Set working directory
WORKDIR /app

# Copy Go module files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Build the Go app
RUN go build -o main .

# Create necessary directories
RUN mkdir -p generated_videos/thumbnails temp_code

# Expose port
EXPOSE 8000

# Run the application
CMD ["./main"]
